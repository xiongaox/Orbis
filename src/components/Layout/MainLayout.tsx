/**
 * 模块定位：
 * - 主要目标：提供应用的基础布局框架
*/

import { cloneElement, isValidElement, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import SideDrawer from '../UI/SideDrawer';
import { INLINE_DRAWER_WIDTH, inlineDrawerOffset } from '../UI/inlineDrawerLayout';
import { useLayoutMode } from '../../hooks/useLayoutMode';
import { useRegisterMobileDrawers } from '../../contexts/MobileNavContext';
import type { ChartType } from '../../types';

interface MainLayoutProps {
    sidebar?: ReactNode;
    insightPanel?: ReactNode;
    liuYiPanel?: ReactNode;
    /** 所属模块 id：移动端底栏据此注册「案例 / 参考面板」抽屉回调 */
    chart?: ChartType;
    children: ReactNode;
}

/**
 * 统一布局结构组件
 * 左侧栏 + 中间内容 + 右侧栏（干支留意 + 智能咨询参考）
 */
export default function MainLayout({ sidebar, insightPanel, liuYiPanel, chart, children }: MainLayoutProps) {
    const { isPadLandscape, useDesktopLayout, isMobile } = useLayoutMode();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);

    const hasRightPanel = useMemo(() => Boolean(liuYiPanel || insightPanel), [liuYiPanel, insightPanel]);

    // 并排式抽屉只在手机端启用；Pad 横屏保留浮层式，避免改变既有 Pad 视觉预期。
    // 主内容的平移量直接复用侧栏宽度表达式（INLINE_DRAWER_WIDTH），无需测量 DOM：
    // 左抽屉推出 → 主内容右移 +W；右抽屉推出 → 左移 -W；同时只可能开一个。
    const inlineDrawer = isMobile;
    const drawerSize = isPadLandscape ? 'xs' : 'xxs';
    const panelSize = isPadLandscape ? 'md' : 'sm';
    const inlineOffset = inlineDrawer
        ? isSidebarOpen
            ? inlineDrawerOffset(INLINE_DRAWER_WIDTH[drawerSize], 'left')
            : isRightPanelOpen
                ? inlineDrawerOffset(INLINE_DRAWER_WIDTH[panelSize], 'right')
                : undefined
        : undefined;

    // 移动端底栏注册：手机上「案例 / 参考面板」入口由底部导航接管
    useRegisterMobileDrawers(chart ?? null, {
        // 底栏槽位点击：左右抽屉互斥——打开一侧时先关掉另一侧，
        // 否则两个抽屉同时打开，后渲染的那个会叠在上层盖住前一个。
        openCase: sidebar
            ? () => {
                const next = !isSidebarOpen;
                setIsRightPanelOpen(false);
                setIsSidebarOpen(next);
            }
            : undefined,
        openPanel: hasRightPanel
            ? () => {
                const next = !isRightPanelOpen;
                setIsSidebarOpen(false);
                setIsRightPanelOpen(next);
            }
            : undefined,
        // 排盘类模块：左抽屉是案例列表，右抽屉是排盘信息
        caseLabel: '案例',
        panelLabel: '排盘信息',
        // 并排式抽屉状态：打开时滑动改为「关闭」，而不是再开一层
        inlineOpen: inlineDrawer && (isSidebarOpen || isRightPanelOpen),
        inlineSide: isSidebarOpen ? 'left' : isRightPanelOpen ? 'right' : undefined,
        closeInline: () => {
            setIsSidebarOpen(false);
            setIsRightPanelOpen(false);
        },
    });

    const sidebarNode = useMemo(() => {
        if (!sidebar) return null;
        const variant = useDesktopLayout ? 'sidebar' : 'drawer';
        if (isValidElement(sidebar)) {
            return cloneElement(sidebar as React.ReactElement, {
                variant,
                ...(variant === 'drawer' ? { onDrawerClose: () => setIsSidebarOpen(false) } : {}),
            } as Record<string, unknown>);
        }
        return sidebar;
    }, [sidebar, useDesktopLayout]);

    if (useDesktopLayout) {
        return (
            <div className="flex flex-1 min-h-0 overflow-hidden">
                {sidebarNode && (
                    <div className="w-56 2xl:w-64 flex-shrink-0 h-full">
                        {sidebarNode}
                    </div>
                )}
                <main className="flex-1 min-h-0 min-w-0 overflow-hidden flex flex-col">
                    {children}
                </main>
                {hasRightPanel && (
                    <aside className="w-80 bg-card border-l border-border flex flex-col min-h-0 flex-shrink-0">
                        {liuYiPanel && (
                            <div className="border-b border-border">
                                {liuYiPanel}
                            </div>
                        )}
                        {insightPanel && (
                            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
                                {insightPanel}
                            </div>
                        )}
                    </aside>
                )}
            </div>
        );
    }

    // 移动端和 Pad 端都使用竖线把手，不再显示顶部 bar
    const showTopBar = false;

    return (
        <div className="flex flex-1 min-h-0 overflow-hidden relative">
            {/* 并排式抽屉：主内容整体平移让位（宽度不变、不重排），侧栏从侧边推出。
                只移动不缩放，正文可读性不受影响；关闭后 transform 归零。
                主内容不再包内缩圆角外框：那圈 m-2 + 边框会白占 16px 间距，
                正文自身的 px-2 已足够贴边；侧栏仍是浮起圆角卡片。
                Pad 横屏仍用浮层式，避免与既有 Pad 布局的视觉预期冲突。 */}
            <main
                className="relative flex-1 min-h-0 min-w-0 flex flex-col transition-transform duration-300 ease-out bg-background will-change-transform"
                style={inlineOffset ? { transform: inlineOffset } : undefined}
            >
                {/* 并排式抽屉打开时，主内容上的透明点击区负责关闭（无遮罩，所以不影响观感） */}
                {inlineDrawer && (isSidebarOpen || isRightPanelOpen) && (
                    <button
                        type="button"
                        aria-label="关闭侧栏"
                        onClick={() => {
                            setIsSidebarOpen(false);
                            setIsRightPanelOpen(false);
                        }}
                        className="absolute inset-0 z-40"
                    />
                )}
                {showTopBar && (
                    <div className="px-3 py-2 border-b border-border/40 bg-background/70 backdrop-blur-sm flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            {sidebar && (
                                <button
                                    type="button"
                                    onClick={() => setIsSidebarOpen(true)}
                                    className="px-3 py-1.5 rounded-lg border border-border bg-card/60 text-sm text-foreground hover:bg-muted/40 transition-colors"
                                >
                                    案例
                                </button>
                            )}
                            {hasRightPanel && (
                                <button
                                    type="button"
                                    onClick={() => setIsRightPanelOpen(true)}
                                    className="px-3 py-1.5 rounded-lg border border-border bg-card/60 text-sm text-foreground hover:bg-muted/40 transition-colors"
                                >
                                    参考面板
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <div className="flex-1 min-h-0 overflow-hidden flex flex-col relative">
                    {children}

                    {/* Pad 端：隐藏式边缘“把手”（手机端由底部导航接管，不再显示） */}
                    {!isMobile && sidebar && (
                        <button
                            type="button"
                            onClick={() => setIsSidebarOpen(true)}
                            className="absolute left-0 top-[40%] -translate-y-1/2 z-30 w-8 h-28 bg-transparent flex items-center justify-start group focus:outline-none"
                            aria-label="打开案例"
                        >
                            {/* 可见部分：细线；触摸/点击面积来自 button 的宽度 */}
                            <span className="w-[3px] h-20 rounded-r bg-primary/35 group-hover:bg-primary/70 group-active:bg-primary/80 transition-colors shadow-[0_0_0_1px_rgba(0,0,0,0.04)] dark:shadow-none" />

                            {/* 桌面 hover 提示（触控设备一般不出现） */}
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="px-2 py-1 rounded-md text-xs bg-card border border-border shadow-sm text-foreground/80 whitespace-nowrap">
                                    案例
                                </span>
                            </span>
                        </button>
                    )}

                    {!isMobile && hasRightPanel && (
                        <button
                            type="button"
                            onClick={() => setIsRightPanelOpen(true)}
                            className="absolute right-0 top-[40%] -translate-y-1/2 z-30 w-8 h-28 bg-transparent flex items-center justify-end group focus:outline-none"
                            aria-label="打开参考面板"
                        >
                            <span className="w-[3px] h-20 rounded-l bg-primary/35 group-hover:bg-primary/70 group-active:bg-primary/80 transition-colors shadow-[0_0_0_1px_rgba(0,0,0,0.04)] dark:shadow-none" />

                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="px-2 py-1 rounded-md text-xs bg-card border border-border shadow-sm text-foreground/80 whitespace-nowrap">
                                    参考
                                </span>
                            </span>
                        </button>
                    )}
                </div>
            </main>

            {sidebar && (
                <SideDrawer
                    open={isSidebarOpen}
                    title="案例"
                    side="left"
                    inline={inlineDrawer}
                    hideHeader={isPadLandscape}
                    size={drawerSize}
                    onClose={() => setIsSidebarOpen(false)}
                >
                    {sidebarNode}
                </SideDrawer>
            )}

            {hasRightPanel && (
                <SideDrawer
                    open={isRightPanelOpen}
                    title="参考面板"
                    side="right"
                    inline={inlineDrawer}
                    hideHeader={isPadLandscape}
                    size={panelSize}
                    onClose={() => setIsRightPanelOpen(false)}
                >
                    {/* 整体可滚动，干支留意可以滚出视野 */}
                    <div className="h-full overflow-y-auto">
                        {liuYiPanel && (
                            <div className="border-b border-border">
                                {liuYiPanel}
                            </div>
                        )}
                        {insightPanel && isValidElement(insightPanel)
                            ? cloneElement(insightPanel as React.ReactElement, { flat: true } as Record<string, unknown>)
                            : insightPanel
                        }
                    </div>
                </SideDrawer>
            )}
        </div>
    );
}
