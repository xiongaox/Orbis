/**
 * 模块定位：移动端底栏「锁定快捷切换」的显示重排（纯函数）。
 *
 * 背景：底栏分两页（术数页 / 案例学习页），最多锁定 2 个槽位作为快捷切换页。
 * 需求：第二次锁定后要与第一次锁定处在同一列位置——点同一屏幕位置即可来回切页，
 * 不必把手指移到最左。
 *
 * 规则（锁定顺序按 lockOrder，最多 2 个）：
 * - 两锁分处不同页：把「后锁定」的槽位挪到「先锁定」槽位所在的列（按列占比换算，
 *   两页列数不同也对得齐），另一页保持原样。
 * - 两锁同处一页：两槽收成一个「循环槽」——只显示当前激活的那个，另一个同锁槽移除，
 *   放在两槽中靠前的列位；点该槽即在两者之间切换（循环逻辑由底栏 withLockCycling 负责）。
 *
 * 本函数只做展示层重排，不写任何存储：取消锁定后自然复原。
 */

export interface LockLayoutSlot {
    key: string;
    lockable: boolean;
    locked: boolean;
    active: boolean;
}

export function reorderPagesForLock<T extends LockLayoutSlot>(
    pages: [T[], T[]],
    lockOrder: string[],
): [T[], T[]] {
    const orderOf = (key: string) => {
        const index = lockOrder.indexOf(key);
        return index < 0 ? Number.MAX_SAFE_INTEGER : index;
    };

    // 收集两页所有「可锁定且已锁定」的槽位（带所在页与列下标）
    const locked: { page: 0 | 1; index: number; slot: T }[] = [];
    pages.forEach((list, page) => {
        list.forEach((slot, index) => {
            if (slot.lockable && slot.locked) {
                locked.push({ page: page as 0 | 1, index, slot });
            }
        });
    });

    // 少于两个锁定：不做任何重排
    if (locked.length < 2) return pages;

    // 按锁定先后排序，取最早的两个（系统上限就是 2）
    locked.sort((a, b) => orderOf(a.slot.key) - orderOf(b.slot.key));
    const first = locked[0];
    const second = locked[1];

    const result: [T[], T[]] = [pages[0].slice(), pages[1].slice()];

    if (first.page !== second.page) {
        // 跨页：以「第一页（术数页）锁定槽」所在列为基准，把第二页的锁定槽挪到同一列。
        // 用第一页的列做基准而非「谁先锁」，因为第一页开头有固定的万年历、末尾固定
        // 个人中心，其可锁槽恒落在中间列，第二页对齐到这些列一定合法；反过来对齐可能
        // 落到万年历的位置上。这样无论先锁哪一页，同一屏幕位置都能来回切页。
        const page0Lock = first.page === 0 ? first : second;
        const page1Lock = first.page === 1 ? first : second;

        const list = result[1];
        const fromIndex = list.findIndex((slot) => slot.key === page1Lock.slot.key);
        if (fromIndex < 0) return pages;

        const [moved] = list.splice(fromIndex, 1);
        // 插入列 = 第一页锁定槽的列，且不越过第二页末尾固定的个人中心
        const insertAt = Math.max(0, Math.min(page0Lock.index, list.length - 1));
        list.splice(insertAt, 0, moved);
        return result;
    }

    // 同页两锁：收成一个循环槽，只显示当前激活的那个，放到两槽中靠前的列位
    const page = first.page;
    const a = first.slot;
    const b = second.slot;
    const insertIndex = Math.max(0, Math.min(pages[page].length, Math.min(first.index, second.index)));
    const shown = a.active ? a : b.active ? b : a;
    const filtered = result[page].filter((slot) => slot.key !== a.key && slot.key !== b.key);
    filtered.splice(Math.min(insertIndex, filtered.length), 0, shown);
    result[page] = filtered;
    return result;
}
