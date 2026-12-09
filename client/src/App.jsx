import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as api from './api.js';
import { columnTitle } from './columns.js';
import { I18nContext, detectLang, makeT } from './i18n.js';
import Toolbar from './components/Toolbar.jsx';
import AddProblem from './components/AddProblem.jsx';
import StatsBar from './components/StatsBar.jsx';
import Board from './components/Board.jsx';
import DurationModal from './components/DurationModal.jsx';
import LanguageModal from './components/LanguageModal.jsx';
import CodeModal from './components/CodeModal.jsx';
import CloseWorkspaceModal from './components/CloseWorkspaceModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import PaidWarningModal from './components/PaidWarningModal.jsx';

const LANG_CACHE_KEY = 'leetcode-tracker-ui-lang';

function cachedLang() {
  try {
    const value = localStorage.getItem(LANG_CACHE_KEY);
    return value === 'tr' || value === 'en' ? value : null;
  } catch {
    return null;
  }
}

function elapsedMinutes(startedAt) {
  const start = Date.parse(String(startedAt).replace(' ', 'T') + 'Z');
  if (Number.isNaN(start)) return null;
  return Math.max(1, Math.round((Date.now() - start) / 60000));
}

export default function App() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);
  const [langInfo, setLangInfo] = useState({ vscode: true, languages: [] });
  const [workspace, setWorkspace] = useState(null);
  const [settings, setSettings] = useState({
    confirmCloseWorkspace: true,
    autoCloseVsCode: true,
    autoSave: true,
    autoCloseSupported: true,
    autoCloseNote: '',
    platform: 'win32',
    lastLang: null,
    uiLang: null,
    fileLang: null,
  });
  const noticeTimer = useRef(null);
  const initialized = useRef(false);

  const lang = settings.uiLang || cachedLang() || detectLang();
  api.setApiLang(lang);
  const t = useMemo(() => makeT(lang), [lang]);
  const i18n = useMemo(() => ({ lang, t }), [lang, t]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t('app.title');
    try {
      localStorage.setItem(LANG_CACHE_KEY, lang);
    } catch {}
  }, [lang, t]);

  const notify = useCallback((type, text) => {
    clearTimeout(noticeTimer.current);
    setNotice({ type, text });
    const base = type === 'error' ? 8000 : 4000;
    noticeTimer.current = setTimeout(() => setNotice(null), Math.max(base, text.length * 70));
  }, []);

  const refresh = useCallback(
    async (silent = false) => {
      try {
        setProblems(await api.listProblems());
      } catch (err) {
        if (!silent) notify('error', err.message);
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  const loadLanguages = useCallback(async (refreshList = false) => {
    setLangInfo(await api.getLanguages(refreshList));
  }, []);

  useEffect(() => {
    refresh();
    api.getWorkspace().then(setWorkspace).catch(() => {});
    api
      .getSettings()
      .then(async s => {
        setSettings(s);
        if (!initialized.current && (!s.uiLang || !s.fileLang)) {
          initialized.current = true;
          const detected = detectLang();
          setSettings(await api.updateSettings({ uiLang: s.uiLang || detected, fileLang: s.fileLang || s.uiLang || detected }));
        }
      })
      .catch(() => {});
  }, [refresh]);

  useEffect(() => {
    loadLanguages().catch(() => {});
  }, [lang, loadLanguages]);

  const persist = useCallback(
    async (id, changes) => {
      let failed = false;
      try {
        await api.updateProblem(id, changes);
      } catch (err) {
        failed = true;
        notify('error', t('n.saveFailed', { message: err.message }));
      }
      await refresh(failed);
    },
    [notify, refresh, t]
  );

  const addProblem = useCallback(
    async problem => {
      const dup = problem.lc_number && problems.find(p => p.lc_number === problem.lc_number);
      if (dup) {
        notify('error', t('n.duplicate', { number: problem.lc_number, title: dup.title }));
        return false;
      }
      try {
        const created = await api.createProblem(problem);
        setProblems(prev => [...prev, created]);
        notify('info', t('n.added', { title: created.title }));
        return true;
      } catch (err) {
        notify('error', err.message);
        await refresh(true);
        return false;
      }
    },
    [problems, notify, refresh, t]
  );

  const requestMove = useCallback(
    ({ id, from, to, index }) => {
      if (to === from) return persist(id, { position: index });
      if (to === 'backlog') return persist(id, { status: 'backlog', position: index });
      const problem = problems.find(p => p.id === id);
      const elapsed = problem?.started_at ? elapsedMinutes(problem.started_at) : null;
      return new Promise(resolve => {
        setModal({
          mode: 'move',
          id,
          to,
          index,
          initial: elapsed ?? problem?.minutes ?? '',
          fromTimer: elapsed != null,
          problemTitle: problem?.title,
          resolve,
        });
      });
    },
    [problems, persist]
  );

  const editMinutes = useCallback(problem => {
    setModal({ mode: 'edit', id: problem.id, initial: problem.minutes ?? '', problemTitle: problem.title });
  }, []);

  const confirmModal = useCallback(
    async minutes => {
      const m = modal;
      setModal(null);
      if (m.mode === 'move') await persist(m.id, { status: m.to, minutes, position: m.index });
      else await persist(m.id, { minutes });
      m.resolve?.();
    },
    [modal, persist]
  );

  const cancelModal = useCallback(() => {
    modal?.resolve?.();
    setModal(null);
  }, [modal]);

  const removeProblem = useCallback(
    async problem => {
      const active = workspace?.problemId === problem.id;
      if (!window.confirm(t(active ? 'n.deleteConfirmActive' : 'n.deleteConfirm', { title: problem.title }))) return;
      try {
        await api.deleteProblem(problem.id);
        setProblems(prev => prev.filter(p => p.id !== problem.id));
        if (active) setWorkspace(null);
      } catch (err) {
        notify('error', t('n.deleteFailed', { message: err.message }));
        await refresh(true);
      }
    },
    [notify, refresh, workspace, t]
  );

  const solveProblem = useCallback(
    async problem => {
      if (workspace && workspace.problemId !== problem.id) {
        const other = problems.find(p => p.id === workspace.problemId);
        notify('error', t('n.closeOtherFirst', { title: other ? other.title : t('n.otherProblem') }));
        return;
      }
      if (workspace) {
        try {
          await api.openWorkspace(problem.id, workspace.lang);
          notify('info', t('n.reopening'));
        } catch (err) {
          notify('error', err.message);
        }
        return;
      }
      setModal({ mode: 'language', problem });
    },
    [workspace, problems, notify, t]
  );

  const openWithLanguage = useCallback(
    async (solveLang, confirmPremium = false) => {
      const problem = modal?.problem;
      if (!problem) return;
      try {
        const res = await api.openWorkspace(problem.id, solveLang, confirmPremium);
        setWorkspace(res.workspace);
        setSettings(prev => ({ ...prev, lastLang: solveLang }));
        setModal(null);
        const windowNote = settings.autoCloseVsCode
          ? t('n.autoCloseInfo')
          : t(settings.platform === 'win32' ? 'n.manualCloseWin' : 'n.manualCloseOther');
        const lines = [
          t('n.opening', { lang: res.workspace.langLabel, restored: res.restored ? t('n.restored') : '' }),
          ...res.warnings,
          windowNote,
          t(settings.autoSave ? 'n.autoSaveOn' : 'n.autoSaveOff'),
        ];
        notify(res.warnings.length ? 'error' : 'info', lines.join(' '));
        await refresh(true);
      } catch (err) {
        if (err.code === 'premium_confirm' && !confirmPremium) {
          setModal({ mode: 'premium', problem, lang: solveLang });
          return;
        }
        notify('error', err.message);
        api.getWorkspace().then(setWorkspace).catch(() => {});
      }
    },
    [modal, notify, refresh, settings, t]
  );

  const refreshLanguages = useCallback(async () => {
    try {
      await loadLanguages(true);
    } catch (err) {
      notify('error', err.message);
    }
  }, [notify, loadLanguages]);

  const doCloseWorkspace = useCallback(
    async dontShowAgain => {
      try {
        if (dontShowAgain) setSettings(await api.updateSettings({ confirmCloseWorkspace: false }));
        notify('info', t('n.closing'));
        const res = await api.closeWorkspace();
        setWorkspace(null);
        setModal(null);
        const lines = [t(res.saved ? 'n.closedSaved' : 'n.closed'), ...res.warnings];
        notify(res.warnings.length ? 'error' : 'info', lines.join(' '));
        await refresh(true);
      } catch (err) {
        notify('error', t('n.closeFailed', { message: err.message }));
        api.getWorkspace().then(setWorkspace).catch(() => {});
      }
    },
    [notify, refresh, t]
  );

  const requestCloseWorkspace = useCallback(() => {
    if (settings.confirmCloseWorkspace) setModal({ mode: 'close' });
    else doCloseWorkspace(false);
  }, [settings, doCloseWorkspace]);

  const updateSetting = useCallback(
    async changes => {
      setSettings(prev => ({ ...prev, ...changes }));
      try {
        setSettings(await api.updateSettings(changes));
      } catch (err) {
        notify('error', t('n.settingFailed', { message: err.message }));
        api.getSettings().then(setSettings).catch(() => {});
      }
    },
    [notify, t]
  );

  const showCode = useCallback(
    async problem => {
      try {
        const data = await api.getCode(problem.id);
        setModal({ mode: 'code', problem, data });
      } catch (err) {
        notify('error', err.message);
      }
    },
    [notify]
  );

  const importData = useCallback(
    async data => {
      const list = Array.isArray(data) ? data : data?.problems;
      if (!Array.isArray(list)) {
        notify('error', t('n.importShape'));
        return;
      }
      if (!window.confirm(t('n.importConfirm', { count: list.length }))) return;
      try {
        const res = await api.importProblems(data);
        setProblems(res.problems);
        notify('info', t('n.imported', { count: res.imported }));
      } catch (err) {
        notify('error', t('n.importFailed', { message: err.message }));
        await refresh(true);
      }
    },
    [notify, refresh, t]
  );

  return (
    <I18nContext.Provider value={i18n}>
      <div className="app">
        <header className="app-header">
          <h1>{t('app.title')}</h1>
          <Toolbar
            onImport={importData}
            onError={msg => notify('error', msg)}
            onOpenSettings={() => setModal({ mode: 'settings' })}
            onChangeLang={uiLang => updateSetting({ uiLang })}
          />
        </header>

        {notice && (
          <div className={`notice notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
            <span>{notice.text}</span>
            <button type="button" className="icon-btn" aria-label={t('common.close')} onClick={() => setNotice(null)}>
              ×
            </button>
          </div>
        )}

        <AddProblem existing={problems} onAdd={addProblem} />
        <StatsBar problems={problems} />

        {loading ? (
          <p className="muted">{t('common.loading')}</p>
        ) : (
          <Board
            problems={problems}
            workspace={workspace}
            platform={settings.platform}
            onMove={requestMove}
            onDelete={removeProblem}
            onEditMinutes={editMinutes}
            onSolve={solveProblem}
            onShowCode={showCode}
            onCloseWorkspace={requestCloseWorkspace}
          />
        )}

        {modal?.mode === 'language' && (
          <LanguageModal
            problem={modal.problem}
            languages={langInfo.languages}
            vscode={langInfo.vscode}
            defaultLang={modal.problem.code_lang || settings.lastLang}
            settings={settings}
            onChangeSetting={updateSetting}
            onConfirm={openWithLanguage}
            onCancel={() => setModal(null)}
            onRefresh={refreshLanguages}
          />
        )}

        {modal?.mode === 'code' && (
          <CodeModal
            problem={modal.problem}
            data={modal.data}
            langLabel={langInfo.languages.find(l => l.id === modal.data.lang)?.label || modal.data.lang}
            onClose={() => setModal(null)}
          />
        )}

        {modal?.mode === 'close' && workspace && (
          <CloseWorkspaceModal
            problemTitle={problems.find(p => p.id === workspace.problemId)?.title || ''}
            workspace={workspace}
            settings={settings}
            onConfirm={doCloseWorkspace}
            onCancel={() => setModal(null)}
          />
        )}

        {modal?.mode === 'premium' && (
          <PaidWarningModal
            problem={{ number: modal.problem.lc_number, title: modal.problem.title }}
            body={t('paidSolve.body')}
            confirmLabel={t('paidSolve.confirm')}
            onConfirm={() => openWithLanguage(modal.lang, true)}
            onCancel={() => setModal(null)}
          />
        )}

        {modal?.mode === 'settings' &&<SettingsModal settings={settings} onChange={updateSetting} onClose={() => setModal(null)} />}

        {(modal?.mode === 'move' || modal?.mode === 'edit') && (
          <DurationModal
            title={modal.mode === 'move' ? t('duration.titleMove', { column: columnTitle(modal.to, t) }) : t('duration.titleEdit')}
            problemTitle={modal.problemTitle}
            initial={modal.initial}
            fromTimer={modal.fromTimer}
            onConfirm={confirmModal}
            onCancel={cancelModal}
          />
        )}
      </div>
    </I18nContext.Provider>
  );
}
