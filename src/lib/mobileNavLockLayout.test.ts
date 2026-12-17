import { describe, it, expect } from 'vitest';
import { reorderPagesForLock, type LockLayoutSlot } from './mobileNavLockLayout';

const slot = (key: string, extra: Partial<LockLayoutSlot> = {}): LockLayoutSlot => ({
    key,
    lockable: true,
    locked: false,
    active: false,
    ...extra,
});

describe('reorderPagesForLock', () => {
    it('跨页锁定：后锁定槽挪到先锁定槽所在列（同位置切页）', () => {
        // 第一页：A(首页,不可锁) B C D(个人中心,不可锁)；先锁 C
        // 第二页：E F G H(个人中心)；后锁 E
        const p0 = [
            slot('A', { lockable: false }),
            slot('B'),
            slot('C', { locked: true, active: true }),
            slot('D', { lockable: false }),
        ];
        const p1 = [
            slot('E', { locked: true }),
            slot('F'),
            slot('G'),
            slot('H', { lockable: false }),
        ];
        const [, next1] = reorderPagesForLock([p0, p1], ['C', 'E']);
        // E 从列 0 挪到列 2，与 C 同列
        expect(next1.map((s) => s.key)).toEqual(['F', 'G', 'E', 'H']);
    });

    it('跨页锁定（反序：先锁第二页 E 再锁第一页 C）仍对齐到第一页锁定槽所在列', () => {
        const p0 = [
            slot('A', { lockable: false }),
            slot('B'),
            slot('C', { locked: true, active: true }),
            slot('D', { lockable: false }),
        ];
        const p1 = [
            slot('E', { locked: true }),
            slot('F'),
            slot('G'),
            slot('H', { lockable: false }),
        ];
        const [, next1] = reorderPagesForLock([p0, p1], ['E', 'C']);
        // 以第一页 C(列 2) 为基准，E 仍挪到列 2，且不吃掉万年历
        expect(next1.map((s) => s.key)).toEqual(['F', 'G', 'E', 'H']);
    });

    it('同页双锁：收成一个循环槽，只显示当前激活项，放在靠前列位', () => {
        // 先锁 C，再锁 B；当前激活 C
        const p0 = [
            slot('A', { lockable: false }),
            slot('B', { locked: true }),
            slot('C', { locked: true, active: true }),
            slot('D', { lockable: false }),
        ];
        const p1 = [slot('E'), slot('F'), slot('G'), slot('H', { lockable: false })];
        const [next0] = reorderPagesForLock([p0, p1], ['C', 'B']);
        // B、C 合并到列 1，显示激活的 C => A,C,D
        expect(next0.map((s) => s.key)).toEqual(['A', 'C', 'D']);
    });

    it('同页双锁激活切换为另一项后，显示另一项', () => {
        const p0 = [
            slot('A', { lockable: false }),
            slot('B', { locked: true, active: true }),
            slot('C', { locked: true }),
            slot('D', { lockable: false }),
        ];
        const p1 = [slot('E'), slot('F'), slot('G'), slot('H', { lockable: false })];
        const [next0] = reorderPagesForLock([p0, p1], ['C', 'B']);
        expect(next0.map((s) => s.key)).toEqual(['A', 'B', 'D']);
    });

    it('不足两个锁定：原样返回', () => {
        const p0 = [slot('A', { lockable: false }), slot('B', { locked: true }), slot('D', { lockable: false })];
        const p1 = [slot('E'), slot('F', { lockable: false })];
        const [n0, n1] = reorderPagesForLock([p0, p1], ['B']);
        expect(n0.map((s) => s.key)).toEqual(['A', 'B', 'D']);
        expect(n1.map((s) => s.key)).toEqual(['E', 'F']);
    });
});
