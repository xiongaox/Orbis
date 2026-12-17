
import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { type QimenPalace } from '../QimenChart';
import {
    calculateQimen,
    calculateQimenNow,
    initCspWasm,
    type QimenHeader,
    type PaiPanMethod
} from '../../../../lib/csp-qimen/qimenService';
import { qimenCaseService, caseCustomJu, type QimenCase } from '../../../../services/qimenCaseService';
import { type GlobalPattern } from '../../../../lib/csp-qimen/patternDetector';
import { type PillarKey } from '../QimenJuInfo';
import { getXunKong, ZHI_PALACE_MAP, MA_XING_MAP } from '../utils/qimenInfoUtils';
import { useLayoutMode } from '../../../../hooks/useLayoutMode';
import { useToast } from '../../../../hooks/useToast';
import type { QimenLockedSnapshot } from '../../../../lib/lockedChartStorage';
import type { QimenLifePanIntent } from '../../../../data/caseConstants';

// 默认空的宫位数据
const EMPTY_PALACES: QimenPalace[] = Array.from({ length: 9 }, (_, i) => ({
    position: i + 1,
    gongName: ['', '坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'][i + 1],
    tianPan: '',
    diPan: '',
    men: '',
    xing: '',
    shen: '',
}));

// 默认信息栏数据
const DEFAULT_HEADER: QimenHeader = {
    solarDate: '',
    lunarDate: '',
    time: '',
    ju: '',
    jieQi: '',
    xunShou: '',
    zhiFu: '',
    zhiShi: '',
    maXing: '',
    kongWang: '',
    siZhu: { year: '', month: '', day: '', hour: '' },
};

interface UseQimenStateOptions {
    lockedSnapshot?: QimenLockedSnapshot;
    /** 八字送来的「终身局」意图：以案例出生时间起临时局，离开奇门菜单即作废 */
    lifePanIntent?: QimenLifePanIntent | null;
}

export function useQimenState({ lockedSnapshot, lifePanIntent }: UseQimenStateOptions = {}) {
    const { isPadLandscape, useDesktopLayout } = useLayoutMode();
    // 删除失败反馈：随返回值下发到侧栏列表（列表壳持有展示位置）
    const { toast, showToast } = useToast();
    const initialLockedSnapshotRef = useRef(lockedSnapshot);
    const initialLockedSnapshot = initialLockedSnapshotRef.current;
    const [selectedCaseId, setSelectedCaseId] = useState<string | null>(initialLockedSnapshot?.selectedCaseId ?? null);
    const [selectedPalace, setSelectedPalace] = useState<number | null>(null);

    // 时间选择器状态
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState<Date>(() => (
        initialLockedSnapshot ? new Date(initialLockedSnapshot.selectedDate) : new Date()
    ));

    // 新建案例弹窗状态
    const [isNewCaseModalOpen, setIsNewCaseModalOpen] = useState(false);

    // 真实数据状态
    const [palaces, setPalaces] = useState<QimenPalace[]>(EMPTY_PALACES);
    const [header, setHeader] = useState<QimenHeader>(DEFAULT_HEADER);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [paiPanMethod, setPaiPanMethod] = useState<PaiPanMethod>(initialLockedSnapshot?.paiPanMethod ?? 'zhirun');
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [editingCase, setEditingCase] = useState<QimenCase | null>(null);
    const [currentCase, setCurrentCase] = useState<QimenCase | null>(initialLockedSnapshot?.currentCase ?? null);
    // 全局格局状态
    const [globalPatterns, setGlobalPatterns] = useState<GlobalPattern[]>([]);

    // 全局格局弹窗状态
    const [selectedPattern, setSelectedPattern] = useState<GlobalPattern | null>(null);

    // 自定义局数状态：恢复锁定快照时以案例自身局数为准（局数属于案例，不是页面设置）
    const [customJu, setCustomJu] = useState<number>(() => (
        initialLockedSnapshot?.currentCase
            ? caseCustomJu(initialLockedSnapshot.currentCase)
            : initialLockedSnapshot?.customJu ?? 0
    ));  // 0=自动计算
    const [isCustomJuModalOpen, setIsCustomJuModalOpen] = useState(false);

    // AI 提示词弹窗状态
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);

    // 终身局临时态（仅从八字案例跳入时存在）：caseName 供保存预填，date 为起局时间
    const [lifePan, setLifePan] = useState<{ caseName: string; date: Date } | null>(null);
    // 终身局保存预填草稿：点「保存」后弹出的新建案例弹窗自动带上名称与时间
    const [lifePanDraft, setLifePanDraft] = useState<{ title: string; date: Date } | null>(null);

    // 移动端宫位显示设置状态（默认显示长生诀与宫位信息，十神默认关闭）
    const [mobileShowChangSheng, setMobileShowChangSheng] = useState(true);
    const [mobileShowShiShen, setMobileShowShiShen] = useState(false);
    const [mobileShowPalaceMeta, setMobileShowPalaceMeta] = useState(true);
    const handleMobileToggleCS = () => {
        if (!mobileShowChangSheng) { setMobileShowChangSheng(true); setMobileShowShiShen(false); }
        else { setMobileShowChangSheng(false); }
    };
    const handleMobileToggleSS = () => {
        if (!mobileShowShiShen) { setMobileShowShiShen(true); setMobileShowChangSheng(false); }
        else { setMobileShowShiShen(false); }
    };
    const handleMobileTogglePM = () => setMobileShowPalaceMeta(!mobileShowPalaceMeta);

    // Pad/移动端抽屉状态
    const [isCaseListOpen, setIsCaseListOpen] = useState(false);
    const [isInfoOpen, setIsInfoOpen] = useState(false);

    // 空亡驿马选择状态（默认时柱）
    const [selectedKongWangKey, setSelectedKongWangKey] = useState<PillarKey>('hour');
    const [selectedMaXingKey, setSelectedMaXingKey] = useState<PillarKey>('hour');

    // 动态计算当前选中柱对应的马/空宫位
    const dynamicMaKong = useMemo(() => {
        const siZhu = header.siZhu;
        const pillarMap: Record<PillarKey, string> = {
            year: siZhu.year,
            month: siZhu.month,
            day: siZhu.day,
            hour: siZhu.hour,
        };

        // 计算选中柱的空亡
        const kongGanZhi = pillarMap[selectedKongWangKey];
        const kongStr = getXunKong(kongGanZhi);
        const kongPositions = kongStr.split('').map(z => ZHI_PALACE_MAP[z] || 0).filter(p => p > 0);

        // 计算选中柱的驿马
        const maGanZhi = pillarMap[selectedMaXingKey];
        const maZhi = maGanZhi?.slice(1);
        const maChar = maZhi ? MA_XING_MAP[maZhi] || '' : '';
        const maPosition = maChar ? ZHI_PALACE_MAP[maChar] || 0 : 0;

        return { kongPositions, maPosition };
    }, [header.siZhu, selectedKongWangKey, selectedMaXingKey]);

    // 根据指定日期计算奇门盘
    const calculateQimenByDate = useCallback(async (
        date: Date,
        juOverride?: number,
        methodOverride?: PaiPanMethod,
    ) => {
        setIsLoading(true);
        setError(null);
        setSelectedDate(date);
        // 重排盘即离开终身局临时态（翻时辰/选案例/改局数等都会走到这里）
        setLifePan(null);

        // 使用传入的 juOverride 或当前 customJu 状态
        const effectiveJu = juOverride !== undefined ? juOverride : customJu;

        try {
            const result = await calculateQimen({
                year: date.getFullYear(),
                month: date.getMonth() + 1,
                day: date.getDate(),
                hour: date.getHours(),
                minute: date.getMinutes(),
            }, methodOverride ?? paiPanMethod, effectiveJu);

            if (result) {
                setPalaces(result.palaces);
                setHeader(result.header);
                setGlobalPatterns(result.globalPatterns);
            } else {
                setError('计算失败');
            }
        } catch (e) {
            console.error('计算奇门盘失败:', e);
            setError('计算失败');
        } finally {
            setIsLoading(false);
        }
    }, [paiPanMethod, customJu]);

    // 计算当前时间的奇门盘
    const calculateNow = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        setSelectedDate(new Date());
        // 回到「现在」= 离开当前案例：取消选中并清空案例标题，避免顶部显示的案例
        // 与当前时间对不上（只取消选中，不删除案例；与上/下局的语义一致）。
        setSelectedCaseId(null);
        setCurrentCase(null);
        // 重置自定义局数为自动计算
        setCustomJu(0);
        setLifePan(null);

        try {
            const result = await calculateQimenNow(paiPanMethod);
            if (result) {
                setPalaces(result.palaces);
                setHeader(result.header);
                setGlobalPatterns(result.globalPatterns);
            } else {
                setError('计算失败');
            }
        } catch (e) {
            console.error('计算奇门盘失败:', e);
            setError('计算失败');
        } finally {
            setIsLoading(false);
        }
    }, [paiPanMethod]);

    // 上一时辰（减2小时）
    const handlePrevHour = useCallback(async () => {
        const newDate = new Date(selectedDate);
        newDate.setHours(newDate.getHours() - 2);

        // 清除案例选择状态：局数属于案例，离开案例即回到自动局
        setSelectedCaseId(null);
        setCurrentCase(null);
        setCustomJu(0);

        await calculateQimenByDate(newDate, 0);
    }, [selectedDate, calculateQimenByDate]);

    // 下一时辰（加2小时）
    const handleNextHour = useCallback(async () => {
        const newDate = new Date(selectedDate);
        newDate.setHours(newDate.getHours() + 2);

        // 清除案例选择状态：局数属于案例，离开案例即回到自动局
        setSelectedCaseId(null);
        setCurrentCase(null);
        setCustomJu(0);

        await calculateQimenByDate(newDate, 0);
    }, [selectedDate, calculateQimenByDate]);

    /** 选中案例：按案例自身固化的盘式与局数排盘（页面级临时自定义局数不参与） */
    const handleSelectCase = useCallback(async (id: string, caseItem: QimenCase) => {
        setSelectedCaseId(id);
        setCurrentCase(caseItem);
        if (caseItem.pai_pan_method) setPaiPanMethod(caseItem.pai_pan_method);
        const ju = caseCustomJu(caseItem);
        setCustomJu(ju);
        if (caseItem.test_date) {
            await calculateQimenByDate(new Date(caseItem.test_date), ju, caseItem.pai_pan_method);
        }
    }, [calculateQimenByDate]);

    /**
     * 自定义局数只作用于当前案例：有选中案例时写回该案例的 qimen_data.custom_ju，
     * 没选中案例（临时盘）只改本次盘面。
     */
    const handleApplyCustomJu = useCallback(async (ju: number) => {
        setCustomJu(ju);
        if (currentCase) {
            try {
                const updated = await qimenCaseService.updateCase(currentCase.id, {
                    qimen_data: { ...(currentCase.qimen_data ?? {}), custom_ju: ju },
                });
                setCurrentCase(updated);
            } catch (e) {
                console.error(e);
                showToast('局数保存失败', 'error');
            }
        }
        await calculateQimenByDate(selectedDate, ju);
    }, [currentCase, selectedDate, calculateQimenByDate, showToast]);

    // 终身局意图：起临时局（无案例归属、自动局）。排盘完成后才标记 lifePan，
    // 因为 calculateQimenByDate 内部会清空 lifePan（任何重排盘都终止临时态）
    const startLifePan = useCallback(async (intent: QimenLifePanIntent) => {
        setSelectedCaseId(null);
        setCurrentCase(null);
        setCustomJu(0);
        await calculateQimenByDate(new Date(intent.birthDate), 0);
        setLifePan({ caseName: intent.caseName, date: new Date(intent.birthDate) });
    }, [calculateQimenByDate]);

    const lifePanSeqRef = useRef<number | null>(null);
    useEffect(() => {
        if (lifePanIntent) {
            if (lifePanSeqRef.current === lifePanIntent.seq) return;
            lifePanSeqRef.current = lifePanIntent.seq;
            void startLifePan(lifePanIntent);
            return;
        }
        // 意图被清空 = 已离开奇门菜单：临时局消失，回到当前时间盘
        if (lifePanSeqRef.current !== null) {
            lifePanSeqRef.current = null;
            setLifePan(null);
            setLifePanDraft(null);
            void calculateNow();
        }
    }, [lifePanIntent, startLifePan, calculateNow]);

    // 终身局「保存」：弹出新建案例弹窗并预填名称与起局时间（用户确认后才落库）
    const handleSaveLifePan = useCallback(() => {
        if (!lifePan) return;
        setEditingCase(null);
        setLifePanDraft({ title: `【终身局】${lifePan.caseName}`, date: lifePan.date });
        setIsNewCaseModalOpen(true);
    }, [lifePan]);

    // 初始化 WASM 并恢复锁定快照或计算当前时间的盘。
    // 只执行一次：依赖里的 calculateQimenByDate / calculateNow 会随盘式与局数变化重建引用，
    // 若不加守卫，选中案例切换盘式时会重跑初始化，用「当前时间」覆盖掉刚要展示的案例时间。
    // initialLockedSnapshot 本身来自 ref（进程内恒定），不存在需要重新初始化的输入。
    const didInitRef = useRef(false);
    useEffect(() => {
        if (didInitRef.current) return;
        didInitRef.current = true;
        const init = async () => {
            await initCspWasm();
            // 终身局意图接管首盘（含锁定恢复场景），避免两路排盘并发竞态；
            // 首盘由上面的 lifePanIntent effect 负责
            if (lifePanIntent) return;
            if (initialLockedSnapshot) {
                await calculateQimenByDate(
                    new Date(initialLockedSnapshot.selectedDate),
                    initialLockedSnapshot.customJu,
                    initialLockedSnapshot.paiPanMethod,
                );
                return;
            }
            await calculateNow();
        };
        init();
    }, [calculateNow, calculateQimenByDate, initialLockedSnapshot, lifePanIntent]);

    const lockSnapshot = useMemo((): QimenLockedSnapshot => ({
        version: 1,
        capturedAt: new Date().toISOString(),
        selectedCaseId,
        currentCase,
        selectedDate: selectedDate.toISOString(),
        paiPanMethod,
        customJu,
    }), [
        selectedCaseId,
        currentCase,
        selectedDate,
        paiPanMethod,
        customJu,
    ]);

    // 删除案例（二次确认在 QimenCaseList 内弹，此处只做落库与状态清理）
    const handleDeleteCase = async (id: string) => {
        try {
            await qimenCaseService.deleteCase(id);
            setRefreshTrigger(prev => prev + 1);
            if (selectedCaseId === id) {
                setSelectedCaseId(null);
            }
        } catch (e) {
            console.error(e);
            showToast('删除失败，请重试', 'error');
        }
    };

    // 编辑案例
    const handleEditCase = (caseItem: QimenCase) => {
        setEditingCase(caseItem);
        setIsNewCaseModalOpen(true);
    };

    return {
        // App settings
        isPadLandscape,
        useDesktopLayout,

        // Basic states
        palaces,
        header,
        globalPatterns,
        isLoading,
        error,

        // App Methods
        calculateNow,
        calculateQimenByDate,
        handlePrevHour,
        handleNextHour,
        handleSelectCase,
        handleApplyCustomJu,
        handleDeleteCase,
        handleEditCase,
        /** 删除等操作失败的反馈状态（各端列表壳经 feedback 消费） */
        caseListToast: toast,

        // Form & Params
        paiPanMethod, setPaiPanMethod,
        selectedDate, setSelectedDate,
        customJu, setCustomJu,

        // Case state
        selectedCaseId, setSelectedCaseId,
        currentCase, setCurrentCase,
        editingCase, setEditingCase,
        refreshTrigger, setRefreshTrigger,

        // 终身局临时态：lifePan 非空时右侧「说明」旁才出现「保存」按钮，
        // 平铺盘/案例盘传 undefined，按钮不渲染
        lifePan,
        onSaveLifePan: lifePan ? handleSaveLifePan : undefined,
        lifePanDraft, setLifePanDraft,

        // Info Modals
        selectedPalace, setSelectedPalace,
        selectedPattern, setSelectedPattern,

        // Modal toggles
        isDatePickerOpen, setIsDatePickerOpen,
        isNewCaseModalOpen, setIsNewCaseModalOpen,
        isCustomJuModalOpen, setIsCustomJuModalOpen,
        isAiModalOpen, setIsAiModalOpen,

        // Misc mobile / pad
        mobileShowChangSheng, setMobileShowChangSheng,
        mobileShowShiShen, setMobileShowShiShen,
        mobileShowPalaceMeta, setMobileShowPalaceMeta,
        handleMobileToggleCS, handleMobileToggleSS, handleMobileTogglePM,
        isCaseListOpen, setIsCaseListOpen,
        isInfoOpen, setIsInfoOpen,

        selectedKongWangKey, setSelectedKongWangKey,
        selectedMaXingKey, setSelectedMaXingKey,
        dynamicMaKong,
        lockSnapshot,
    };
}
