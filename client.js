/**
 * dsh-model_group — 按接入来源分组浏览模型，并在选中后立即切换当前会话模型。
 *
 * 设计要点：
 * 1. 数据全部来自宿主每会话的模型目录（ctx.modelDirectories.directoryFor(sessionId).store），
 *    因此列出的来源与模型必然就是"当前真正可切换"的那一份，不做任何硬编码或猜测。
 * 2. 入口不再是输入框工具行上的独立按钮，而是并入官方模型选择菜单
 *    （conversation.input.model.options 插槽），菜单行点击后从右侧展开抽屉。
 * 3. 抽屉顶部让出 --dsh-frame-top-clearance，避免与 Windows 自绘标题栏的窗口控件重合。
 * 4. 点击模型即刻调用 directory.select()，成功后关闭抽屉，不再有二次确认。
 */
window.__ModuleLoader__.load({
  id: 'dsh-model_group',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /** 本地化命名空间，同时用于 locale 注册与 CSS 标记。 */
    const NS = 'dsh-model_group';
    /** 样式表在 head 中的唯一标记。 */
    const CSS_ID = 'dsh-model_group/styles.css';
    /** 最近一次选择的本地记录键（与宿主目录互为补充，不作为权威来源）。 */
    const STORAGE_KEY = 'dsh-model_group:selection';

    /* ------------------------------------------------------------------ */
    /* 文案                                                                */
    /* ------------------------------------------------------------------ */

    const zh = {
      'meta.title': '模型来源',
      'meta.description':
        '按宿主实际注册的接入来源分组浏览可切换模型。第一层只显示来源，点开某个来源后用右侧抽屉展开其下模型，选中即刻切换当前会话。',
      'row.label': '模型来源',
      'row.hint': '打开模型来源抽屉，按接入来源浏览并切换模型',
      'row.none': '未选择',
      'row.sources': '{n} 个来源',
      'drawer.title': '模型来源',
      'drawer.subtitle.sources': '先选择接入来源，再展开其中的模型',
      'drawer.subtitle.models': '{name} · {n} 个模型',
      'drawer.refresh': '刷新目录',
      'drawer.close': '关闭',
      'drawer.back': '返回接入来源',
      'status.loading': '正在读取模型目录…',
      'status.retry': '重试',
      'empty.sources': '没有发现任何可用的接入来源',
      'empty.models': '该来源下暂无可用模型',
      'empty.search': '没有匹配的模型',
      'source.current': '当前',
      'source.failedTitle': '以下来源读取失败',
      'models.search': '搜索模型',
      'model.current': '当前使用',
      'model.switching': '切换中…',
      'model.textOnly': '文本',
      'model.textImage': '文本 + 图像',
      'error.switch': '切换模型失败',
      'error.directory': '读取模型目录失败',
      'error.unavailable': '该会话不支持切换模型',
      'footer.selected': '当前会话：{name}',
      'footer.unselected': '尚未选择模型',
      'footer.summary': '{sources} 个来源 · {models} 个模型',
      'a11y.dialog': '模型来源抽屉',
    };

    const en = {
      'meta.title': 'Model sources',
      'meta.description':
        'Browse switchable models grouped by the access sources the host actually registers. The first level lists sources only; pick one to open a drawer with its models, and selecting a model switches the current session immediately.',
      'row.label': 'Model sources',
      'row.hint': 'Open the model source drawer to browse and switch models by access source',
      'row.none': 'Not selected',
      'row.sources': '{n} sources',
      'drawer.title': 'Model sources',
      'drawer.subtitle.sources': 'Pick an access source first, then choose one of its models',
      'drawer.subtitle.models': '{name} · {n} models',
      'drawer.refresh': 'Refresh catalog',
      'drawer.close': 'Close',
      'drawer.back': 'Back to sources',
      'status.loading': 'Loading the model catalog…',
      'status.retry': 'Retry',
      'empty.sources': 'No access source is available',
      'empty.models': 'No model is available for this source',
      'empty.search': 'No matching model',
      'source.current': 'Current',
      'source.failedTitle': 'These sources failed to load',
      'models.search': 'Search models',
      'model.current': 'In use',
      'model.switching': 'Switching…',
      'model.textOnly': 'Text',
      'model.textImage': 'Text + image',
      'error.switch': 'Failed to switch model',
      'error.directory': 'Failed to read the model catalog',
      'error.unavailable': 'This session cannot switch models',
      'footer.selected': 'Current session: {name}',
      'footer.unselected': 'No model selected yet',
      'footer.summary': '{sources} sources · {models} models',
      'a11y.dialog': 'Model source drawer',
    };

    /** locale 绑定成功后的翻译函数；失败时回落到内置中文词典。 */
    let boundTranslate = null;

    /** 把 {name} 形式的占位符替换成实际值。 */
    function interpolate(template, params) {
      if (params === undefined || params === null) return String(template);
      return String(template).replace(/\{(\w+)\}/g, function (match, key) {
        return params[key] === undefined || params[key] === null ? match : String(params[key]);
      });
    }

    /** 读取文案：优先宿主 locale，其次内置中文词典，最后原样返回键名。 */
    function t(key, params) {
      if (boundTranslate) {
        try {
          const resolved = boundTranslate(key, params);
          if (resolved !== undefined && resolved !== null && resolved !== key) return resolved;
        } catch (error) {
          /* 宿主 locale 暂不可用时静默回落到内置词典 */
        }
      }
      const template = zh[key] === undefined ? key : zh[key];
      return interpolate(template, params);
    }

    /* ------------------------------------------------------------------ */
    /* 抽屉状态                                                            */
    /* ------------------------------------------------------------------ */

    const panelListeners = new Set();

    /** 抽屉的模块级状态：shell.overlay 是 root 作用域，拿不到 sessionId，只能由菜单行交棒。 */
    let panel = {
      open: false,
      /** 'sources' | 'models' */
      level: 'sources',
      /** 进入第二层时锁定的来源 id。 */
      activeProvider: null,
      /** 第二层的搜索词。 */
      query: '',
      /** { sessionId, directory } —— 由菜单行注入。 */
      access: null,
      /** 正在切换的模型键：`<provider>/<model>`。 */
      busy: null,
      /** 抽屉内的错误横幅文案。 */
      error: null,
    };

    function emit(patch) {
      panel = Object.assign({}, panel, patch);
      panelListeners.forEach(function (listener) {
        try {
          listener();
        } catch (error) {
          /* 单个订阅者异常不影响其它订阅者 */
        }
      });
    }

    function subscribePanel(listener) {
      panelListeners.add(listener);
      return function () {
        panelListeners.delete(listener);
      };
    }

    function getPanel() {
      return panel;
    }

    function usePanel() {
      return React.useSyncExternalStore(subscribePanel, getPanel, getPanel);
    }

    /* ------------------------------------------------------------------ */
    /* 选择记录（仅本地留痕，权威状态始终是宿主目录的 current）              */
    /* ------------------------------------------------------------------ */

    let storedSelection = null;

    (function readSelection() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') storedSelection = parsed;
      } catch (error) {
        storedSelection = null;
      }
    })();

    function writeSelection(next) {
      storedSelection = next;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (error) {
        /* 隐私模式等场景下写入失败不影响切换本身 */
      }
    }

    /* ------------------------------------------------------------------ */
    /* 数据小工具                                                          */
    /* ------------------------------------------------------------------ */

    function asArray(value) {
      return Array.isArray(value) ? value : [];
    }

    /** 来源下的模型列表（防御式取值）。 */
    function modelsOf(group) {
      return asArray(group && group.models);
    }

    /** 来源显示名：name → id → 占位符。 */
    function sourceName(group) {
      if (!group) return '—';
      return group.name || group.id || '—';
    }

    /** 在目录里按 provider + model 找到模型与所属来源。 */
    function locate(groups, selection) {
      if (!selection) return null;
      const list = asArray(groups);
      for (let i = 0; i < list.length; i += 1) {
        const group = list[i];
        if (!group || group.id !== selection.provider) continue;
        const models = modelsOf(group);
        for (let j = 0; j < models.length; j += 1) {
          const model = models[j];
          if (model && model.id === selection.model) return { group: group, model: model };
        }
        return { group: group, model: null };
      }
      return null;
    }

    /** 当前选中的展示文案（来源 · 模型）。 */
    function describeSelection(groups, selection) {
      const found = locate(groups, selection);
      if (found && found.model) {
        return sourceName(found.group) + ' · ' + (found.model.name || found.model.id);
      }
      if (found) return sourceName(found.group) + ' · ' + selection.model;
      if (storedSelection && storedSelection.provider === selection.provider && storedSelection.model === selection.model) {
        const storedName = storedSelection.sourceName || storedSelection.provider;
        return storedName + ' · ' + (storedSelection.name || storedSelection.model);
      }
      return selection.provider + ' · ' + selection.model;
    }

    /** 目录里的来源总数与模型总数。 */
    function countCatalog(groups) {
      let models = 0;
      asArray(groups).forEach(function (group) {
        models += modelsOf(group).length;
      });
      return { sources: asArray(groups).length, models: models };
    }

    /** 模型徽标文案（宿主给出的 badge 可能是字符串或本地化对象）。 */
    function badgeText(badge) {
      if (!badge) return null;
      const text = badge.text;
      if (typeof text === 'string') return text;
      if (text && typeof text === 'object') {
        return text.zh || text['zh-CN'] || text.en || null;
      }
      return null;
    }

    /* ------------------------------------------------------------------ */
    /* 图标（不依赖客户端 primitives 包，直接内联 SVG）                     */
    /* ------------------------------------------------------------------ */

    function icon(size, children) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        children,
      );
    }

    function IconLayers(props) {
      const size = (props && props.size) || 14;
      return icon(
        size,
        h('path', { key: 'a', d: 'M8 2.2 14 5.2 8 8.2 2 5.2Z' }),
        h('path', { key: 'b', d: 'M2 8.2 8 11.2 14 8.2' }),
        h('path', { key: 'c', d: 'M2 11.1 8 14.1 14 11.1' }),
      );
    }

    function IconChevronRight(props) {
      const size = (props && props.size) || 14;
      return icon(size, h('path', { d: 'M6 3.5 10.5 8 6 12.5' }));
    }

    function IconChevronLeft(props) {
      const size = (props && props.size) || 14;
      return icon(size, h('path', { d: 'M10 3.5 5.5 8 10 12.5' }));
    }

    function IconClose(props) {
      const size = (props && props.size) || 14;
      return icon(size, h('path', { d: 'M4 4 12 12' }), h('path', { d: 'M12 4 4 12' }));
    }

    function IconRefresh(props) {
      const size = (props && props.size) || 14;
      return icon(
        size,
        h('path', { d: 'M13 8a5 5 0 1 1-1.6-3.7' }),
        h('path', { d: 'M13 2.5V5.2h-2.7' }),
      );
    }

    function IconSearch(props) {
      const size = (props && props.size) || 14;
      return icon(size, h('circle', { cx: 7, cy: 7, r: 4.2 }), h('path', { d: 'M10.2 10.2 13.5 13.5' }));
    }

    function IconCheck(props) {
      const size = (props && props.size) || 14;
      return icon(size, h('path', { d: 'M3 8.4 6.2 11.6 13 4.8' }));
    }

    function IconDot(props) {
      const size = (props && props.size) || 8;
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 8 8',
        'aria-hidden': 'true',
        focusable: 'false',
      }, h('circle', { cx: 4, cy: 4, r: 3.4, fill: 'currentColor' }));
    }

    /* ------------------------------------------------------------------ */
    /* 官方模型菜单里的一行：模型来源                                       */
    /* ------------------------------------------------------------------ */

    /**
     * 渲染在 conversation.input.model.options 里的一行。
     * 继承官方菜单行的排布（min-height 34 / padding 0 8px / 13px），点击后打开抽屉。
     * @param props 由注册时的 inject() 注入：directory / sessionId / available / openDrawer
     */
    function ModelGroupRow(props) {
      const directory = props.directory || null;
      const store = directory && directory.store ? directory.store : null;

      const subscribe = React.useCallback(
        function (listener) {
          return store ? store.subscribe(listener) : function () {};
        },
        [store],
      );
      const getSnapshot = React.useCallback(
        function () {
          return store ? store.getSnapshot() : null;
        },
        [store],
      );
      /** 与宿主模型目录共用一个快照，切换后菜单行文案会自动跟随。 */
      const state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

      /** 菜单展开时官方触发器通常已加载目录；仅在目录仍为空闲状态时兜底一次。 */
      React.useEffect(
        function () {
          if (!store || props.available === false) return;
          try {
            const snapshot = store.getSnapshot();
            if (snapshot && snapshot.status !== 'idle') return;
            Promise.resolve(directory.load()).catch(function () {});
          } catch (error) {
            /* 加载失败由抽屉内的错误提示承担，这里不打断菜单 */
          }
        },
        [store, directory, props.available],
      );

      if (props.available === false) return null;

      const groups = state ? asArray(state.groups) : [];
      const current = state ? state.current : null;
      const summary = countCatalog(groups);
      const valueText = current ? describeSelection(groups, current) : t('row.none');

      return h(
        'div',
        { className: 'dmgr-menu-row' },
        h(
          'button',
          {
            type: 'button',
            className: 'dmgr-menu-btn',
            title: t('row.hint'),
            /* 目录拿不到时不置灰：点开抽屉会显示失败原因，比一个点不动的灰行更好 */
            disabled: props.locked === true,
            onClick: function () {
              /*
               * 官方模型菜单自己 portal 到 document.body 且层级更高；若先开抽屉再关菜单，
               * 抽屉会被菜单浮层盖住。所以先 dismiss（官方会在关闭后把焦点还给触发器），
               * 再打开挂在 shell.overlay 上的抽屉，两者不会互相遮挡。
               */
              if (typeof props.dismiss === 'function') {
                try {
                  props.dismiss();
                } catch (error) {
                  /* 菜单已关闭时 dismiss 可能抛错，不影响抽屉打开 */
                }
              }
              props.openDrawer();
            },
          },
          h(
            'span',
            { className: 'dmgr-menu-label' },
            h(IconLayers, { size: 14 }),
            h('span', null, t('row.label')),
          ),
          h(
            'span',
            { className: 'dmgr-menu-value' },
            h('span', { className: 'dmgr-menu-value-text' }, valueText),
            summary.sources > 0
              ? h('span', { className: 'dmgr-menu-count' }, t('row.sources', { n: summary.sources }))
              : null,
            h(IconChevronRight, { size: 13 }),
          ),
        ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* 抽屉                                                                */
    /* ------------------------------------------------------------------ */

    /** 抽屉外壳：未打开时不渲染，避免常驻一个全屏层。 */
    function DrawerHost() {
      const ui = usePanel();
      if (!ui.open) return null;
      /* directoryFor() 失败时没有目录可订阅，仍要把原因展示出来，不能静默什么都不渲染。 */
      if (!ui.access) return h(DirectoryErrorPanel, { message: ui.error });
      return h(DrawerPanel, { key: ui.access.sessionId });
    }

    /** 目录拿不到时的兜底面板：只有标题、错误原因和关闭按钮。 */
    function DirectoryErrorPanel(props) {
      const panelRef = React.useRef(null);

      React.useEffect(
        function () {
          function onKeyDown(event) {
            if (event.key === 'Escape') {
              event.stopPropagation();
              close();
            }
          }
          document.addEventListener('keydown', onKeyDown, true);
          return function () {
            document.removeEventListener('keydown', onKeyDown, true);
          };
        },
        [],
      );

      React.useEffect(
        function () {
          if (panelRef.current && typeof panelRef.current.focus === 'function') panelRef.current.focus();
        },
        [],
      );

      return h(
        'div',
        { className: 'dmgr-root' },
        h('div', { className: 'dmgr-backdrop', onClick: close, 'aria-hidden': 'true' }),
        h(
          'section',
          {
            className: 'dmgr-panel',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t('a11y.dialog'),
            tabIndex: -1,
            ref: panelRef,
          },
          h(
            'header',
            { className: 'dmgr-header' },
            h(
              'div',
              { className: 'dmgr-title' },
              h('span', { className: 'dmgr-title-text' }, t('drawer.title')),
              h('span', { className: 'dmgr-subtitle' }, t('drawer.subtitle.sources')),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dmgr-icon-btn',
                title: t('drawer.close'),
                'aria-label': t('drawer.close'),
                onClick: close,
              },
              h(IconClose, { size: 15 }),
            ),
          ),
          h(
            'div',
            { className: 'dmgr-body' },
            h(
              'div',
              { className: 'dmgr-banner dmgr-banner-error', role: 'alert' },
              props.message || t('error.directory'),
            ),
          ),
        ),
      );
    }

    function DrawerPanel() {
      const ui = usePanel();
      const access = ui.access;
      const store = access.directory.store;

      const subscribe = React.useCallback(
        function (listener) {
          return store.subscribe(listener);
        },
        [store],
      );
      const getSnapshot = React.useCallback(
        function () {
          return store.getSnapshot();
        },
        [store],
      );
      const state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
      const panelRef = React.useRef(null);
      const [loadError, setLoadError] = React.useState(null);

      /** 打开时主动拉一次目录，否则宿主 store 会停在 idle。 */
      const refresh = React.useCallback(
        function () {
          setLoadError(null);
          Promise.resolve()
            .then(function () {
              return access.directory.load();
            })
            .catch(function (error) {
              setLoadError(String((error && error.message) || error || t('error.directory')));
            });
        },
        [access],
      );

      React.useEffect(
        function () {
          refresh();
        },
        [refresh],
      );

      /** Esc 关闭抽屉（捕获阶段，避免被内部控件吞掉）。 */
      React.useEffect(
        function () {
          function onKeyDown(event) {
            if (event.key === 'Escape') {
              event.stopPropagation();
              close();
            }
          }
          document.addEventListener('keydown', onKeyDown, true);
          return function () {
            document.removeEventListener('keydown', onKeyDown, true);
          };
        },
        [],
      );

      /** 打开后把焦点交给面板，保证键盘可用。 */
      React.useEffect(
        function () {
          if (panelRef.current && typeof panelRef.current.focus === 'function') panelRef.current.focus();
        },
        [],
      );

      const groups = state ? asArray(state.groups) : [];
      const failures = state ? asArray(state.failures) : [];
      const current = state ? state.current : null;
      const status = state ? state.status : 'idle';
      const loading = (status === 'idle' || status === 'loading') && groups.length === 0;

      const activeGroup = ui.activeProvider
        ? groups.filter(function (group) {
            return group && group.id === ui.activeProvider;
          })[0] || null
        : null;

      const errorText = ui.error || loadError || (state && state.error ? state.error : null);

      return h(
        'div',
        { className: 'dmgr-root' },
        h('div', {
          className: 'dmgr-backdrop',
          onClick: close,
          'aria-hidden': 'true',
        }),
        h(
          'section',
          {
            className: 'dmgr-panel',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t('a11y.dialog'),
            tabIndex: -1,
            ref: panelRef,
          },
          h(
            'header',
            { className: 'dmgr-header' },
            ui.level === 'models'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'dmgr-icon-btn',
                    title: t('drawer.back'),
                    'aria-label': t('drawer.back'),
                    onClick: function () {
                      emit({ level: 'sources', activeProvider: null, query: '', error: null });
                    },
                  },
                  h(IconChevronLeft, { size: 15 }),
                )
              : null,
            h(
              'div',
              { className: 'dmgr-title' },
              h('span', { className: 'dmgr-title-text' }, t('drawer.title')),
              h(
                'span',
                { className: 'dmgr-subtitle' },
                ui.level === 'models' && activeGroup
                  ? t('drawer.subtitle.models', {
                      name: sourceName(activeGroup),
                      n: modelsOf(activeGroup).length,
                    })
                  : t('drawer.subtitle.sources'),
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dmgr-icon-btn',
                title: t('drawer.refresh'),
                'aria-label': t('drawer.refresh'),
                onClick: refresh,
              },
              h(IconRefresh, { size: 15 }),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dmgr-icon-btn',
                title: t('drawer.close'),
                'aria-label': t('drawer.close'),
                onClick: close,
              },
              h(IconClose, { size: 15 }),
            ),
          ),
          h(
            'div',
            { className: 'dmgr-body' },
            errorText
              ? h('div', { className: 'dmgr-banner dmgr-banner-error', role: 'alert' }, errorText)
              : null,
            loading
              ? h('div', { className: 'dmgr-placeholder' }, t('status.loading'))
              : ui.level === 'models'
                ? h(ModelsView, {
                    group: activeGroup,
                    groups: groups,
                    current: current,
                    query: ui.query,
                    busy: ui.busy,
                    onQuery: function (value) {
                      emit({ query: value });
                    },
                    onPick: pick,
                  })
                : h(SourcesView, {
                    groups: groups,
                    failures: failures,
                    current: current,
                    onOpen: function (provider) {
                      emit({ level: 'models', activeProvider: provider, query: '', error: null });
                    },
                  }),
          ),
          h(Footer, { groups: groups, current: current }),
        ),
      );
    }

    /** 关闭抽屉并复位内部层级状态。 */
    function close() {
      emit({
        open: false,
        level: 'sources',
        activeProvider: null,
        query: '',
        busy: null,
        error: null,
      });
    }

    /** 第一层：只列接入来源，不出现任何具体模型。 */
    function SourcesView(props) {
      const groups = props.groups;
      if (groups.length === 0 && props.failures.length === 0) {
        return h('div', { className: 'dmgr-placeholder' }, t('empty.sources'));
      }
      return h(
        'div',
        { className: 'dmgr-list' },
        groups.map(function (group) {
          const models = modelsOf(group);
          const isCurrent = props.current !== null && props.current.provider === group.id;
          return h(
            'button',
            {
              key: group.id,
              type: 'button',
              className: 'dmgr-source',
              disabled: models.length === 0,
              onClick: function () {
                if (models.length === 0) return;
                props.onOpen(group.id);
              },
            },
            h('span', { className: 'dmgr-source-icon' }, h(IconLayers, { size: 16 })),
            h(
              'span',
              { className: 'dmgr-source-main' },
              h(
                'span',
                { className: 'dmgr-source-name' },
                sourceName(group),
                isCurrent ? h('span', { className: 'dmgr-tag' }, t('source.current')) : null,
              ),
              h('span', { className: 'dmgr-source-id' }, group.id),
            ),
            h('span', { className: 'dmgr-source-count' }, String(models.length)),
            h('span', { className: 'dmgr-chev' }, h(IconChevronRight, { size: 14 })),
          );
        }),
        props.failures.length > 0
          ? h(
              'div',
              { className: 'dmgr-section' },
              h('div', { className: 'dmgr-section-title' }, t('source.failedTitle')),
              props.failures.map(function (failure) {
                return h(
                  'div',
                  { key: failure.id, className: 'dmgr-failure' },
                  h('span', { className: 'dmgr-failure-name' }, failure.name || failure.id),
                  h('span', { className: 'dmgr-failure-msg' }, failure.message || t('error.directory')),
                );
              }),
            )
          : null,
      );
    }

    /** 第二层：某个来源下的模型，点击即刻切换。 */
    function ModelsView(props) {
      const group = props.group;
      if (!group) {
        return h('div', { className: 'dmgr-placeholder' }, t('empty.models'));
      }
      const models = modelsOf(group);
      if (models.length === 0) {
        return h('div', { className: 'dmgr-placeholder' }, t('empty.models'));
      }
      const keyword = (props.query || '').trim().toLowerCase();
      const visible = keyword
        ? models.filter(function (model) {
            const haystack = [model.name, model.id, model.description]
              .filter(function (part) {
                return typeof part === 'string';
              })
              .join(' ')
              .toLowerCase();
            return haystack.indexOf(keyword) !== -1;
          })
        : models;

      return h(
        'div',
        { className: 'dmgr-list' },
        models.length > 6
          ? h(
              'label',
              { className: 'dmgr-search' },
              h(IconSearch, { size: 14 }),
              h('input', {
                type: 'search',
                className: 'dmgr-search-input',
                value: props.query || '',
                placeholder: t('models.search'),
                onChange: function (event) {
                  props.onQuery(event.target.value);
                },
              }),
            )
          : null,
        visible.length === 0
          ? h('div', { className: 'dmgr-placeholder' }, t('empty.search'))
          : visible.map(function (model) {
              const key = group.id + '/' + model.id;
              const isCurrent =
                props.current !== null &&
                props.current.provider === group.id &&
                props.current.model === model.id;
              const busy = props.busy === key;
              const badge = badgeText(model.badge);
              return h(
                'button',
                {
                  key: model.id,
                  type: 'button',
                  className: 'dmgr-model',
                  'data-current': isCurrent ? 'true' : 'false',
                  disabled: props.busy !== null,
                  onClick: function () {
                    props.onPick(group, model);
                  },
                },
                h(
                  'span',
                  { className: 'dmgr-model-main' },
                  h(
                    'span',
                    { className: 'dmgr-model-name' },
                    h(IconDot, { size: isCurrent ? 8 : 0 }),
                    h('span', { className: 'dmgr-model-name-text' }, model.name || model.id),
                    badge ? h('span', { className: 'dmgr-tag dmgr-tag-muted' }, badge) : null,
                  ),
                  h('span', { className: 'dmgr-model-id' }, model.id),
                  typeof model.description === 'string' && model.description
                    ? h('span', { className: 'dmgr-model-desc' }, model.description)
                    : null,
                ),
                busy
                  ? h('span', { className: 'dmgr-model-state' }, t('model.switching'))
                  : isCurrent
                    ? h('span', { className: 'dmgr-model-state dmgr-model-state-current' }, h(IconCheck, { size: 14 }))
                    : null,
              );
            }),
      );
    }

    /** 底部状态：当前会话模型 + 目录统计。 */
    function Footer(props) {
      const summary = countCatalog(props.groups);
      return h(
        'footer',
        { className: 'dmgr-footer' },
        h(
          'span',
          { className: 'dmgr-footer-current', title: props.current ? describeSelection(props.groups, props.current) : t('footer.unselected') },
          props.current
            ? t('footer.selected', { name: describeSelection(props.groups, props.current) })
            : t('footer.unselected'),
        ),
        h('span', { className: 'dmgr-footer-count' }, t('footer.summary', summary)),
      );
    }

    /**
     * 切换当前会话模型：直接走宿主官方目录，成功即关闭抽屉。
     * 不传 reasoningEffort —— 宿主会自动补该模型的默认档位。
     */
    function pick(group, model) {
      const access = panel.access;
      if (!access || panel.busy) return;
      const key = group.id + '/' + model.id;
      emit({ busy: key, error: null });
      Promise.resolve()
        .then(function () {
          return access.directory.select({ provider: group.id, model: model.id });
        })
        .then(function (result) {
          if (result && result.ok === false) {
            const detail = result.error
              ? (result.error.code ? result.error.code + ': ' : '') + (result.error.message || '')
              : '';
            emit({ busy: null, error: t('error.switch') + (detail ? ' — ' + detail : '') });
            return;
          }
          writeSelection({
            provider: group.id,
            model: model.id,
            name: model.name || model.id,
            sourceName: sourceName(group),
            at: new Date().toISOString(),
          });
          close();
        })
        .catch(function (error) {
          emit({
            busy: null,
            error: t('error.switch') + ' — ' + String((error && error.message) || error),
          });
        });
    }

    /* ------------------------------------------------------------------ */
    /* 样式                                                                */
    /* ------------------------------------------------------------------ */

    const CSS = [
      /* 官方模型菜单里的一行 */
      '.dmgr-menu-row{display:flex;align-items:center;width:100%;}',
      '.dmgr-menu-btn{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:34px;padding:0 8px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer;}',
      '.dmgr-menu-btn:disabled{cursor:default;opacity:.5;}',
      '.dmgr-menu-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '@media (hover:hover){.dmgr-menu-btn:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));}}',
      '.dmgr-menu-label{display:inline-flex;align-items:center;gap:6px;min-width:0;}',
      '.dmgr-menu-value{display:inline-flex;align-items:center;gap:6px;min-width:0;color:var(--dsw-alias-label-secondary);font-size:12px;}',
      '.dmgr-menu-value-text{max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dmgr-menu-count{flex:none;opacity:.75;}',

      /* 抽屉外壳：顶部让出窗口标题栏（含全屏时归零），避免与最小化/最大化/关闭按钮重合 */
      '.dmgr-root{position:fixed;top:var(--dsh-frame-chrome-top,var(--dsh-frame-top-clearance,0px));right:0;bottom:0;left:0;z-index:40;display:flex;justify-content:flex-end;pointer-events:auto;}',
      '.dmgr-backdrop{position:absolute;inset:0;margin:0;padding:0;border:0;background:rgba(15,20,30,.32);cursor:default;}',
      '.dmgr-panel{position:relative;display:flex;flex-direction:column;width:min(420px,92vw);height:100%;background:var(--dsw-alias-bg-layer-1);border-left:1px solid var(--dsw-alias-border-l1);box-shadow:-16px 0 40px rgba(0,0,0,.18);outline:none;color:var(--dsw-alias-label-primary);}',

      /* 头部 */
      '.dmgr-header{display:flex;align-items:center;gap:6px;padding:12px 12px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);}',
      '.dmgr-title{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;}',
      '.dmgr-title-text{font-size:14px;font-weight:600;line-height:20px;}',
      '.dmgr-subtitle{font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dmgr-icon-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;}',
      '.dmgr-icon-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '@media (hover:hover){.dmgr-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary);}}',

      /* 主体 */
      '.dmgr-body{flex:1;min-height:0;overflow:auto;padding:10px 12px 14px;}',
      '.dmgr-list{display:flex;flex-direction:column;gap:6px;}',
      '.dmgr-placeholder{padding:32px 12px;text-align:center;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}',
      '.dmgr-banner{margin-bottom:8px;padding:8px 10px;border-radius:8px;font-size:12px;line-height:18px;}',
      '.dmgr-banner-error{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 38%,transparent);}',

      /* 来源行 */
      '.dmgr-source{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;text-align:left;cursor:pointer;}',
      '.dmgr-source:disabled{cursor:default;opacity:.55;}',
      '.dmgr-source:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '@media (hover:hover){.dmgr-source:not(:disabled):hover{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);}}',
      '.dmgr-source-icon{display:inline-flex;flex:none;color:var(--dsw-alias-label-secondary);}',
      '.dmgr-source-main{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1;}',
      '.dmgr-source-name{display:inline-flex;align-items:center;gap:6px;font-weight:600;line-height:20px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dmgr-source-id{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dmgr-source-count{flex:none;font-size:12px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}',
      '.dmgr-chev{display:inline-flex;flex:none;color:var(--dsw-alias-label-secondary);}',

      /* 模型行 */
      '.dmgr-search{display:flex;align-items:center;gap:6px;padding:0 8px;margin-bottom:2px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;color:var(--dsw-alias-label-secondary);}',
      '.dmgr-search-input{flex:1;min-width:0;height:32px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;outline:none;}',
      '.dmgr-model{display:flex;align-items:center;gap:8px;width:100%;padding:8px 10px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;text-align:left;cursor:pointer;}',
      '.dmgr-model[data-current="true"]{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);}',
      '.dmgr-model:disabled{cursor:progress;}',
      '.dmgr-model:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '@media (hover:hover){.dmgr-model:not(:disabled):hover{background:var(--dsw-alias-bg-layer-2);}}',
      '.dmgr-model-main{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1;}',
      '.dmgr-model-name{display:inline-flex;align-items:center;gap:6px;font-weight:600;line-height:20px;min-width:0;}',
      '.dmgr-model-name-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dmgr-model-id{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dmgr-model-desc{font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}',
      '.dmgr-model-state{flex:none;display:inline-flex;align-items:center;font-size:11px;color:var(--dsw-alias-label-secondary);}',
      '.dmgr-model-state-current{color:var(--dsw-alias-brand-primary);}',

      /* 分组与失败项 */
      '.dmgr-section{margin-top:12px;}',
      '.dmgr-section-title{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);margin:0 2px 4px;}',
      '.dmgr-failure{display:flex;flex-direction:column;gap:1px;padding:6px 8px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);}',
      '.dmgr-failure-name{font-size:12px;font-weight:600;}',
      '.dmgr-failure-msg{font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary);}',

      /* 标签与底部 */
      '.dmgr-tag{display:inline-flex;align-items:center;flex:none;height:18px;padding:0 6px;border-radius:999px;font-size:11px;line-height:18px;font-weight:500;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);}',
      '.dmgr-tag-muted{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);}',
      '.dmgr-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 14px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);}',
      '.dmgr-footer-current{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dmgr-footer-count{flex:none;font-variant-numeric:tabular-nums;}',
    ].join('\n');

    /** 把样式表注入 head；重复安装时复用同一个 style 元素。 */
    function installStyles() {
      if (typeof document === 'undefined') return;
      const selector = 'style[data-plugin-css="' + CSS_ID + '"]';
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('style');
        element.setAttribute('data-plugin-css', CSS_ID);
        document.head.appendChild(element);
      }
      element.textContent = CSS;
    }

    /* ------------------------------------------------------------------ */
    /* 插件入口                                                            */
    /* ------------------------------------------------------------------ */

    function apply(ctx) {
      installStyles();

      try {
        if (ctx && ctx.locale && typeof ctx.locale.register === 'function') {
          ctx.effect(function () {
            return ctx.locale.register(NS, { zh: zh, en: en });
          }, 'dsh-model_group: dictionaries');
          try {
            boundTranslate = ctx.locale.bind(NS);
          } catch (error) {
            boundTranslate = null;
          }
        }
      } catch (error) {
        boundTranslate = null;
      }

      /**
       * inject 里声明的服务会被 Cordis 等待就绪后再执行回调；
       * remote / remote.session 是宿主模型目录解析模型的依赖，必须一并声明。
       */
      ctx.inject(['slots', 'sessions', 'modelDirectories', 'remote', 'remote.session'], function (scope) {
        const slots = scope.slots;
        if (!slots) return undefined;

        const modelDirectories = scope.modelDirectories;
        const sessions = scope.sessions;

        /** 判断会话是否允许切换模型（子代理会话不暴露该能力）。 */
        function isAvailable(sessionId) {
          try {
            if (!sessions || typeof sessions.subagentAddress !== 'function') return true;
            return sessions.subagentAddress(sessionId) === undefined;
          } catch (error) {
            return true;
          }
        }

        /** 菜单行点击：记下本次要操作的会话，再从右侧打开抽屉。 */
        function openFor(sessionId) {
          if (!isAvailable(sessionId)) return;
          let directory = null;
          try {
            directory = modelDirectories.directoryFor(sessionId);
          } catch (error) {
            emit({
              open: true,
              level: 'sources',
              activeProvider: null,
              query: '',
              access: null,
              busy: null,
              error: t('error.directory') + ' — ' + String((error && error.message) || error),
            });
            return;
          }
          emit({
            open: true,
            level: 'sources',
            activeProvider: null,
            query: '',
            access: { sessionId: sessionId, directory: directory },
            busy: null,
            error: null,
          });
          try {
            Promise.resolve(directory.load()).catch(function () {});
          } catch (error) {
            /* 目录加载失败会在抽屉内以状态形式呈现 */
          }
        }

        const disposers = [];

        /* ① 并入官方模型选择菜单：模型来源行 */
        disposers.push(
          slots.inject('conversation.input.model.options', function () {
            return slots.register(
              {
                name: 'conversation.input.model.options',
                id: 'model-group',
                order: 10,
                locale: NS,
                inject: function (sessionId) {
                  let directory = null;
                  try {
                    directory = modelDirectories.directoryFor(sessionId);
                  } catch (error) {
                    directory = null;
                  }
                  return {
                    directory: directory,
                    sessionId: sessionId,
                    available: isAvailable(sessionId),
                    openDrawer: function () {
                      openFor(sessionId);
                    },
                  };
                },
              },
              ModelGroupRow,
            );
          }),
        );

        /* ② 右侧抽屉挂在 root 级浮层 */
        disposers.push(
          slots.inject('shell.overlay', function () {
            return slots.register(
              {
                name: 'shell.overlay',
                id: 'model-group-drawer',
                order: 950,
                locale: NS,
              },
              DrawerHost,
            );
          }),
        );

        return function () {
          disposers.forEach(function (dispose) {
            try {
              if (typeof dispose === 'function') dispose();
            } catch (error) {
              /* 卸载时忽略单个槽位释放失败 */
            }
          });
        };
      });
    }

    return {
      inject: ['slots', 'sessions', 'modelDirectories', 'remote', 'remote.session', 'locale'],
      apply: apply,
      NS: NS,
    };
  },
});
