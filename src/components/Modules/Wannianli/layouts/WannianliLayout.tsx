
import { cn } from '../../../../lib/utils';
import { Calendar, ChevronLeft, ChevronRight, Compass } from 'lucide-react';
import { Solar, Lunar } from 'lunar-typescript';
import { WEEK_DAYS_MON_FIRST, WEEK_DAYS_SUN_FIRST } from '../../../../constants/calendar';
import HolidayCountdown from '../HolidayCountdown';
import SideDrawer from '../../../UI/SideDrawer';
import { INLINE_DRAWER_WIDTH, inlineDrawerOffset } from '../../../UI/inlineDrawerLayout';
import type { CalendarDay } from '../hooks/useWannianliState';

export interface WannianliLayoutProps {
    // 布局模式
    isPadLandscape: boolean;
    useDesktopLayout: boolean;
    isMobileLayout: boolean;

    // 核心状态
    selectedDate: Date;
    setSelectedDate: (d: Date) => void;
    viewDate: Date;
    setViewDate: (d: Date) => void;
    weekStart: 0 | 1;
    setWeekStart: (w: 0 | 1) => void;

    // 抽屉和弹窗开关
    isDatePickerOpen: boolean;
    setIsDatePickerOpen: (v: boolean) => void;
    isCountdownOpen: boolean;
    setIsCountdownOpen: (v: boolean) => void;
    isDetailOpen: boolean;
    setIsDetailOpen: (v: boolean) => void;

    // 已计算的网格数据
    calendarData: CalendarDay[];

    // 跳转四柱八字，以面板当前选中日期起盘（未提供时隐藏入口）
    onGoPaiPan?: (date: Date) => void;
}

export default function WannianliLayout(props: WannianliLayoutProps) {
    const {
        isPadLandscape, useDesktopLayout, isMobileLayout,
        selectedDate, setSelectedDate,
        viewDate, setViewDate,
        weekStart, setWeekStart,
        isCountdownOpen, setIsCountdownOpen,
        isDetailOpen, setIsDetailOpen,
        setIsDatePickerOpen,
        calendarData,
        onGoPaiPan
    } = props;

    // 并排推拉式侧栏：打开时主内容整体平移让位（无遮罩、不叠窗），让位宽度与侧栏宽度共用
    // INLINE_DRAWER_WIDTH。移动端倒计时右滑；Pad 横屏倒计时左滑、日期详情右滑，都走同一套逻辑。
    const countdownInlineOpen = !useDesktopLayout && isCountdownOpen;
    const detailInlineOpen = isPadLandscape && isDetailOpen;
    const inlineOffset = countdownInlineOpen
        ? inlineDrawerOffset(INLINE_DRAWER_WIDTH[isPadLandscape ? 'sm' : 'xs'], isPadLandscape ? 'left' : 'right')
        : detailInlineOpen
            ? inlineDrawerOffset(INLINE_DRAWER_WIDTH.md, 'right')
            : undefined;

    const renderWeekHeader = () => {
        const weekDays = weekStart === 1 ? WEEK_DAYS_MON_FIRST : WEEK_DAYS_SUN_FIRST;

        return (
            <div className={cn(
                'grid grid-cols-7 shrink-0',
                isMobileLayout ? 'gap-1 px-1 py-1.5' : 'gap-2 px-2 py-2'
            )}>
                {weekDays.map((d, i) => (
                    <div key={i} className={cn(
                        'flex items-center justify-center rounded-lg border border-border/40 bg-card/50 shadow-sm transition-colors',
                        isMobileLayout ? 'py-1.5 text-xs font-medium' : 'py-2 text-base md:text-sm font-medium tracking-widest',
                        (d === '周日' || d === '周六') ? "text-primary/80 bg-primary/5 border-primary/20" : "text-muted-foreground/70"
                    )}>
                        {d}
                    </div>
                ))}
            </div>
        );
    };

    const renderCalendarHeader = () => {
        const selectedLunar = Lunar.fromDate(selectedDate);
        const selectedWeekday = WEEK_DAYS_SUN_FIRST[selectedDate.getDay()];

        const headerClassName = cn(
            'border-b border-border/50 bg-background/50 backdrop-blur-md sticky top-0 z-30',
            isMobileLayout
                ? 'px-3 py-2 flex flex-col items-start gap-2'
                : `flex items-center justify-between ${isPadLandscape ? 'px-4 py-3' : 'px-6 py-4'}`
        );

        const monthControl = (
            <div className={cn(
                'flex items-center gap-1 bg-card shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none rounded-xl border border-transparent dark:border-border/60',
                isMobileLayout ? 'h-10 w-full min-w-0 p-1' : 'h-[42px] shrink-0 p-1'
            )}>
                <button
                    onClick={() => {
                        const d = new Date(viewDate); d.setDate(1); d.setMonth(d.getMonth() - 1); setViewDate(d);
                    }}
                    className={cn('h-full rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-all flex items-center justify-center shrink-0', isMobileLayout ? 'px-1.5 w-8' : 'px-1.5')}
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                    onClick={() => setIsDatePickerOpen(true)}
                    className={cn('h-full min-w-0 flex items-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-all group', isMobileLayout ? 'gap-2 px-2.5 flex-1 justify-center' : 'gap-2 px-3')}
                >
                    <Calendar className={cn('shrink-0', isMobileLayout ? 'w-[18px] h-[18px]' : 'w-4 h-4')} />
                    <span className={cn('font-mono font-medium tracking-tight whitespace-nowrap', isMobileLayout ? 'text-sm' : 'text-sm')}>
                        {viewDate.getFullYear()}-{String(viewDate.getMonth() + 1).padStart(2, '0')}
                    </span>
                </button>
                <button
                    onClick={() => {
                        const d = new Date(viewDate); d.setDate(1); d.setMonth(d.getMonth() + 1); setViewDate(d);
                    }}
                    className={cn('h-full rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-all flex items-center justify-center shrink-0', isMobileLayout ? 'px-1.5 w-8' : 'px-1.5')}
                >
                    <ChevronRight className="w-5 h-5" />
                </button>
            </div>
        );

        const todayControl = (
            <button
                onClick={() => { setViewDate(new Date()); setSelectedDate(new Date()); }}
                className={cn('flex items-center justify-center font-medium rounded-xl border border-transparent dark:border-border/60 bg-card shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none hover:shadow-md hover:-translate-y-0.5 text-muted-foreground hover:text-primary transition-all shrink-0', isMobileLayout ? 'h-10 px-3 text-xs' : 'h-[42px] px-4 text-sm')}
            >
                今日
            </button>
        );

        const weekToggleControl = (
            <div className={cn('flex bg-muted p-1 rounded-xl border border-border/40 shrink-0', isMobileLayout ? 'h-10' : 'h-[42px]')}>
                <button onClick={() => setWeekStart(1)} className={cn("w-9 h-full rounded-lg text-sm font-medium transition-all flex items-center justify-center", weekStart === 1 ? "bg-background text-primary shadow-sm" : "text-muted-foreground/70 hover:text-foreground hover:bg-background/40")}>一</button>
                <button onClick={() => setWeekStart(0)} className={cn("w-9 h-full rounded-lg text-sm font-medium transition-all flex items-center justify-center", weekStart === 0 ? "bg-background text-primary shadow-sm" : "text-muted-foreground/70 hover:text-foreground hover:bg-background/40")}>日</button>
            </div>
        );

        const countdownControl = (
            <button type="button" onClick={() => setIsCountdownOpen(true)} className="w-full h-10 px-2 rounded-xl border border-transparent dark:border-border/60 bg-card shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none text-[13px] font-medium text-foreground hover:bg-muted/40 transition-colors">
                倒计时
            </button>
        );

        return (
            <div className={headerClassName}>
                {isMobileLayout ? (
                    <>
                        <div className="w-full flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className="flex items-baseline gap-2">
                                    <h3 className="text-5xl font-serif font-bold text-foreground leading-none">{selectedDate.getDate()}</h3>
                                    <span className="text-lg font-serif font-light text-muted-foreground/75">/ {selectedDate.getMonth() + 1}月 · {selectedDate.getFullYear()}</span>
                                </div>
                                <div className="mt-1 flex items-center gap-2">
                                    <div className="lunar-badge px-3 py-1.5 rounded-lg border shadow-sm flex items-center">
                                        <span className="lunar-badge__text text-xs font-medium tracking-wide font-serif leading-none">{selectedLunar.getMonthInChinese()}月{selectedLunar.getDayInChinese()}</span>
                                    </div>
                                    <span className="text-sm text-muted-foreground/75 font-serif">{selectedWeekday}</span>
                                </div>
                            </div>
                            <div className="pt-1 shrink-0 flex flex-col items-end">
                                <h2 className="font-serif font-bold text-xl text-foreground/85 tracking-wide whitespace-nowrap text-right">{selectedLunar.getYearInGanZhi()}年·{selectedLunar.getMonthInGanZhi().charAt(1)}月</h2>
                                <div className="mt-2 flex items-center justify-end gap-2">{todayControl}{weekToggleControl}</div>
                            </div>
                        </div>
                        <div className="w-full grid grid-cols-[1.8fr_1fr_2.2fr] gap-2 items-stretch">
                            <div className="h-10 px-2 rounded-xl border border-transparent dark:border-border/60 bg-card shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none flex items-center justify-center gap-2 shrink-0 min-w-0">
                                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] text-muted-foreground/80 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-red-500/90 shadow-[0_0_0_2px_rgba(239,68,68,0.18)]" />休假</span><span className="w-px h-4 bg-border/40" />
                                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] text-muted-foreground/80 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-slate-400/95 shadow-[0_0_0_2px_rgba(148,163,184,0.16)]" />补班</span>
                            </div>
                            <div className="min-w-0">{countdownControl}</div>
                            <div className="min-w-0">{monthControl}</div>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="flex items-baseline gap-3 min-w-0">
                            <h2 className="font-serif font-bold text-2xl text-foreground flex items-baseline tracking-widest truncate">
                                <span className="text-foreground/80">{selectedLunar.getYearInGanZhi()}年·{selectedLunar.getMonthInGanZhi().charAt(1)}月</span>
                            </h2>
                        </div>
                        <div className="flex items-center gap-2">{monthControl}{todayControl}{weekToggleControl}</div>
                    </>
                )}
            </div>
        );
    };

    const detailPanel = (
        <div className={cn('flex flex-col bg-muted/5', isMobileLayout ? 'h-auto min-h-0' : 'h-full min-h-0')}>
            {!isMobileLayout && (
                <div className="px-4 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-border/50 bg-background/50 backdrop-blur-sm">
                    <div className="flex items-baseline gap-2">
                        <h3 className="text-4xl sm:text-5xl md:text-6xl font-serif font-bold text-foreground leading-none">{selectedDate.getDate()}</h3>
                        <span className="text-lg sm:text-2xl font-serif font-light text-muted-foreground/60">/ {selectedDate.getMonth() + 1}月 · {selectedDate.getFullYear()}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-4">
                        <div className="lunar-badge px-3 py-1.5 rounded-lg border flex items-center justify-center shadow-sm">
                            <span className="lunar-badge__text text-sm font-medium tracking-wide font-serif leading-none">{Lunar.fromDate(selectedDate).getMonthInChinese()}月{Lunar.fromDate(selectedDate).getDayInChinese()}</span>
                        </div>
                        <div className="text-base text-muted-foreground/60 font-serif">{WEEK_DAYS_SUN_FIRST[selectedDate.getDay()]}</div>
                    </div>
                </div>
            )}
            <div className={cn('space-y-6', isMobileLayout ? 'p-4' : 'flex-1 p-4 sm:p-6 overflow-y-auto')}>
                {/* 四柱干支 */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2"><span className="w-1 h-3 bg-primary rounded-full"></span>四柱干支</div>
                        {onGoPaiPan && (
                            <button
                                type="button"
                                onClick={() => onGoPaiPan(selectedDate)}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg border border-border/60 bg-card text-xs font-medium text-primary shadow-sm hover:bg-primary/10 hover:border-primary/30 active:bg-primary/15 transition-colors focus:outline-none focus-ring"
                            >
                                <Compass className="w-3.5 h-3.5" />
                                去排盘
                            </button>
                        )}
                    </div>
                    <div className={cn('grid', isMobileLayout ? 'grid-cols-4 gap-2' : 'grid-cols-2 md:grid-cols-4 gap-3')}>
                        {[
                            { label: '年柱', val: Lunar.fromDate(selectedDate).getYearInGanZhi() },
                            { label: '月柱', val: Lunar.fromDate(selectedDate).getMonthInGanZhi() },
                            { label: '日柱', val: Lunar.fromDate(selectedDate).getDayInGanZhi() },
                            { label: '时柱', val: Lunar.fromDate(selectedDate).getTimeInGanZhi() }
                        ].map((item, i) => (
                            <div key={i} className={cn('bg-background border border-border/50 rounded-xl flex flex-col items-center justify-between shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 dark:hover:bg-primary/5', isMobileLayout ? 'h-24 py-2' : 'h-28 py-3')}>
                                <div className="text-[10px] text-muted-foreground/60 font-medium tracking-widest uppercase">{item.label}</div>
                                <div className="flex-1 flex flex-col justify-center gap-1">
                                    <span className="font-serif text-xl font-bold text-foreground/90">{item.val[0]}</span>
                                    <span className="font-serif text-xl font-bold text-foreground/90">{item.val[1]}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                {/* 基础信息 */}
                <div className="bg-card/40 border border-border/40 rounded-xl overflow-hidden p-3">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                        {[
                            { label: '生肖', className: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20', content: Lunar.fromDate(selectedDate).getYearShengXiao() },
                            { label: '星座', className: 'text-pink-600 dark:text-pink-400 bg-pink-500/10 border-pink-500/20', content: Solar.fromDate(selectedDate).getXingZuo() },
                            { label: '月相', className: 'text-stone-600 dark:text-stone-400 bg-stone-500/10 border-stone-500/20', content: Lunar.fromDate(selectedDate).getYueXiang() },
                            { label: '物候', className: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20', content: Lunar.fromDate(selectedDate).getWuHou() }
                        ].map((row, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <span className={cn("px-1.5 py-0.5 rounded text-[11px] font-medium border shrink-0 min-w-[36px] text-center", row.className)}>{row.label}</span>
                                <span className="text-sm text-foreground/80 font-medium truncate">{row.content}</span>
                            </div>
                        ))}
                    </div>
                </div>
                {/* 宜忌 */}
                <div className="space-y-3">
                    <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-base shrink-0 font-serif">宜</div>
                            <div className="flex flex-wrap gap-x-1 gap-y-1 text-[13px] leading-relaxed text-emerald-900/80 dark:text-emerald-200/80">
                                {Lunar.fromDate(selectedDate).getDayYi().map((yi, i) => (<span key={i}>{yi}{i < Lunar.fromDate(selectedDate).getDayYi().length - 1 ? '，' : ''}</span>))}
                            </div>
                        </div>
                    </div>
                    <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-base shrink-0 font-serif">忌</div>
                            <div className="flex flex-wrap gap-x-1 gap-y-1 text-[13px] leading-relaxed text-rose-900/80 dark:text-rose-200/80">
                                {Lunar.fromDate(selectedDate).getDayJi().map((ji, i) => (<span key={i}>{ji}{i < Lunar.fromDate(selectedDate).getDayJi().length - 1 ? '，' : ''}</span>))}
                            </div>
                        </div>
                    </div>
                </div>
                {/* 神煞方位 */}
                <div className="bg-card/40 border border-border/40 rounded-xl p-4 space-y-3">
                    <h4 className="text-xs font-bold text-muted-foreground/70 uppercase tracking-widest mb-2 flex items-center gap-2"><span className="w-1 h-3 bg-indigo-500 rounded-full"></span>今日诸神方位</h4>
                    <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                        {[
                            { label: '喜神', val: Lunar.fromDate(selectedDate).getPositionXiDesc() },
                            { label: '福神', val: Lunar.fromDate(selectedDate).getPositionFuDesc() },
                            { label: '财神', val: Lunar.fromDate(selectedDate).getPositionCaiDesc() },
                            { label: '太岁', val: Lunar.fromDate(selectedDate).getDayPositionTaiSuiDesc() },
                            { label: '阳贵神', val: Lunar.fromDate(selectedDate).getPositionYangGuiDesc() },
                            { label: '阴贵神', val: Lunar.fromDate(selectedDate).getPositionYinGuiDesc() },
                        ].map((item, i) => (
                            <div key={i} className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground">{item.label}</span><span className="font-bold text-foreground/90">{item.val}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className={cn('flex flex-1 h-full min-h-0 overflow-hidden relative bg-background', useDesktopLayout ? 'flex-row' : 'flex-col')}>
            {useDesktopLayout && (
                <HolidayCountdown
                    onSelectDate={(date: Date) => { setSelectedDate(date); setViewDate(date); }}
                />
            )}
            <main
                className={cn("relative flex-shrink-0 flex flex-col min-h-0 transition-transform duration-300 ease-out will-change-transform", isPadLandscape ? 'h-full w-full border-r-0 overflow-y-auto' : useDesktopLayout ? 'h-full w-[65%] border-r border-border/50' : 'h-full w-full', isMobileLayout && 'overflow-y-auto')}
                style={inlineOffset ? { transform: inlineOffset } : undefined}
            >
                {/* 并排式侧栏打开时，主内容上的透明点击区负责关闭（无遮罩，不影响观感） */}
                {(countdownInlineOpen || detailInlineOpen) && (
                    <button
                        type="button"
                        aria-label="关闭侧栏"
                        onClick={() => { setIsCountdownOpen(false); setIsDetailOpen(false); }}
                        className="absolute inset-0 z-40"
                    />
                )}
                {renderCalendarHeader()}
                <div className={cn(isMobileLayout ? 'flex flex-col bg-muted/5 relative items-stretch justify-start p-2 pt-1' : isPadLandscape ? 'flex flex-col bg-muted/5 relative items-center justify-start p-2' : 'flex-1 flex flex-col overflow-hidden bg-muted/5 relative items-center justify-center p-2')}>
                    {isPadLandscape && (
                        <>
                            <button type="button" onClick={() => { setIsDetailOpen(false); setIsCountdownOpen(true); }} className="absolute left-0 top-1/2 -translate-y-1/2 z-30 w-8 h-28 bg-transparent flex items-center justify-start group focus:outline-none" aria-label="打开节日倒计时">
                                <span className="w-[3px] h-20 rounded-r bg-primary/35 group-hover:bg-primary/70 group-active:bg-primary/80 transition-colors shadow-[0_0_0_1px_rgba(0,0,0,0.04)] dark:shadow-none" />
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"><span className="px-2 py-1 rounded-md text-xs bg-card border border-border shadow-sm text-foreground/80 whitespace-nowrap">倒计时</span></span>
                            </button>
                            <button type="button" onClick={() => { setIsCountdownOpen(false); setIsDetailOpen(true); }} className="absolute right-0 top-1/2 -translate-y-1/2 z-30 w-8 h-28 bg-transparent flex items-center justify-end group focus:outline-none" aria-label="打开日期详情">
                                <span className="w-[3px] h-20 rounded-l bg-primary/35 group-hover:bg-primary/70 group-active:bg-primary/80 transition-colors shadow-[0_0_0_1px_rgba(0,0,0,0.04)] dark:shadow-none" />
                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"><span className="px-2 py-1 rounded-md text-xs bg-card border border-border shadow-sm text-foreground/80 whitespace-nowrap">详情</span></span>
                            </button>
                        </>
                    )}
                    <div className={cn('w-full flex flex-col', isMobileLayout ? 'max-w-none justify-start' : 'max-w-4xl flex-1 justify-center')}>
                        {renderWeekHeader()}
                        <div className={cn(isMobileLayout ? 'grid grid-cols-7 gap-1 px-1' : 'flex-1 grid grid-cols-7 grid-rows-6 gap-2 px-2 mt-2')}>
                            {calendarData.map((day, index: number) => (
                                <div
                                    key={index}
                                    onClick={() => { const date = new Date(day.solar.getYear(), day.solar.getMonth() - 1, day.solar.getDay()); setSelectedDate(date); if (!day.isCurrentMonth) { setViewDate(date); } }}
                                    className={cn('relative flex flex-col justify-center transition-all duration-200 cursor-pointer group', isMobileLayout ? 'aspect-[0.84] rounded-lg p-1' : 'rounded-xl p-1 md:p-2', "bg-card shadow-[0_2px_6px_rgba(0,0,0,0.02)] border border-border/40 dark:border-border/40 dark:shadow-none", "hover:shadow-[0_8px_16px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 hover:z-10", day.isSelected ? "!bg-primary/10 !border-transparent shadow-none !opacity-100 z-20" : day.isHoliday ? "bg-red-100/50 dark:bg-red-900/20 border-red-500/20 dark:border-red-500/20" : "", !day.isCurrentMonth && !day.isSelected && "opacity-40 grayscale-[0.8] shadow-none bg-muted/30 border-transparent")}
                                >
                                    {isMobileLayout ? (
                                        (day.isHoliday || day.isWork) && (<span className={cn('absolute top-1 right-1 w-1.5 h-1.5 rounded-full', day.isHoliday ? 'bg-red-500' : 'bg-slate-400')} />)
                                    ) : (
                                        <>
                                            {day.isHoliday && (<div className="absolute top-1 right-1 w-5 h-5 rounded-md text-xs font-bold flex items-center justify-center bg-red-500 text-white opacity-90">休</div>)}
                                            {day.isWork && (<div className="absolute top-1 right-1 w-5 h-5 rounded-md text-xs font-bold flex items-center justify-center bg-slate-500 text-white opacity-90">班</div>)}
                                        </>
                                    )}
                                    <div className="flex flex-col items-center justify-center z-10 w-full gap-0.5">
                                        <span className={cn('font-mono transition-all mb-0.5', isMobileLayout ? 'text-lg leading-none' : 'text-2xl md:text-3xl leading-none', day.isToday ? "text-primary drop-shadow-[0_2px_8px_rgba(var(--primary),0.3)]" : day.isSelected ? "text-primary" : (day.isHoliday || (day.isWeekend && !day.isWork)) ? "text-red-500/80" : "text-foreground group-hover:text-primary", !day.isCurrentMonth && !day.isToday && !day.isSelected && "text-muted-foreground/30")}>
                                            {day.solar.getDay()}
                                        </span>
                                        <span className={cn('font-bold truncate', isMobileLayout ? 'text-[11px] leading-none px-1' : 'text-[16px] leading-none px-2', day.isSelected || day.isJieQi ? "text-primary/100" : day.isHoliday ? "text-red-500/60" : "text-muted-foreground/60")}>
                                            {day.bottomText}
                                        </span>
                                        <span className={cn('font-serif mt-1', isMobileLayout ? 'text-[10px] leading-none' : 'text-[14.4px] leading-none', day.isSelected ? "text-primary/80" : "text-muted-foreground/60")}>
                                            {day.ganZhi}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                {isMobileLayout && (
                    <section className="mt-2 border-t border-border/40 bg-background/70 backdrop-blur-sm">
                        {detailPanel}
                    </section>
                )}
            </main>
            {useDesktopLayout && (
                <aside className="flex-1 min-h-0 flex flex-col border-l border-border/50">
                    {detailPanel}
                </aside>
            )}
            {!useDesktopLayout && (
                <SideDrawer open={isCountdownOpen} title="节日倒计时" side={isPadLandscape ? 'left' : 'right'} size={isPadLandscape ? 'sm' : 'xs'} hideHeader={isPadLandscape} inline onClose={() => setIsCountdownOpen(false)}>
                    <HolidayCountdown variant="drawer" onSelectDate={(date: Date) => { setSelectedDate(date); setViewDate(date); setIsCountdownOpen(false); }} />
                </SideDrawer>
            )}
            {isPadLandscape && (
                <SideDrawer open={isDetailOpen} title="日期详情" side="right" hideHeader={isPadLandscape} inline onClose={() => setIsDetailOpen(false)}>
                    {detailPanel}
                </SideDrawer>
            )}
        </div>
    );
}
