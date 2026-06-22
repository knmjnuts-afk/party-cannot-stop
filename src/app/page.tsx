"use client";

import { useState, useCallback } from "react";
import {
  CalendarClock,
  Pizza,
  DollarSign,
  Plus,
  Check,
  Users,
  Sparkles,
  ArrowRight,
  Receipt,
  Trash2,
} from "lucide-react";

const INITIAL_USERS = ["张三", "李四", "王五", "赵六"];

type TabId = "heatmap" | "poll" | "bill";

interface TabItem {
  id: TabId;
  label: string;
  icon: typeof CalendarClock;
  color: string;
  activeColor: string;
  bgColor: string;
}

const tabs: TabItem[] = [
  {
    id: "heatmap",
    label: "时间热力图",
    icon: CalendarClock,
    color: "text-violet-500",
    activeColor: "bg-violet-500",
    bgColor: "bg-violet-50",
  },
  {
    id: "poll",
    label: "活动大投票",
    icon: Pizza,
    color: "text-pink-500",
    activeColor: "bg-pink-500",
    bgColor: "bg-pink-50",
  },
  {
    id: "bill",
    label: "聚会账单 AA",
    icon: DollarSign,
    color: "text-emerald-500",
    activeColor: "bg-emerald-500",
    bgColor: "bg-emerald-50",
  },
];

type Day = "friday" | "saturday" | "sunday";

const DAYS: Day[] = ["friday", "saturday", "sunday"];

const DAY_LABELS: Record<Day, string> = {
  friday: "星期五",
  saturday: "星期六",
  sunday: "星期日",
};

function formatTime(h: number, m: number): string {
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const TIME_SLOTS: string[] = (() => {
  const slots: string[] = [];
  for (let h = 8; h <= 23; h++) {
    slots.push(formatTime(h, 0));
    if (h < 23) slots.push(formatTime(h, 30));
  }
  return slots;
})();

const INITIAL_ACTIVITIES = [
  { id: "1", name: "吃火锅", votes: 0 },
  { id: "2", name: "打羽毛球", votes: 0 },
  { id: "3", name: "密室逃脱", votes: 0 },
];

/* ───── Tab 1: 时间热力图 ───── */

function TimeHeatmap({
  users,
  currentUser,
  availability,
  onAvailabilityChange,
}: {
  users: string[];
  currentUser: string;
  availability: Record<string, Set<string>>;
  onAvailabilityChange: React.Dispatch<React.SetStateAction<Record<string, Set<string>>>>;
}) {
  const [selectStart, setSelectStart] = useState<{
    day: Day;
    time: string;
  } | null>(null);

  const slotKey = (day: Day, time: string) => `${day}-${time}`;

  const userSet = availability[currentUser];

  function getTimesInRange(day: Day, t1: string, t2: string): string[] {
    const i1 = TIME_SLOTS.indexOf(t1);
    const i2 = TIME_SLOTS.indexOf(t2);
    const lo = Math.min(i1, i2);
    const hi = Math.max(i1, i2);
    return TIME_SLOTS.slice(lo, hi + 1);
  }

  function handleCellClick(day: Day, time: string) {
    const key = slotKey(day, time);
    const currentSet = availability[currentUser];
    const isSelected = currentSet.has(key);

    // Clicking a green cell → toggle just this one cell off
    if (isSelected) {
      onAvailabilityChange((prev) => {
        const next = new Set(prev[currentUser]);
        next.delete(key);
        return { ...prev, [currentUser]: next };
      });
      setSelectStart(null);
      return;
    }

    // No active start → mark this cell as start
    if (!selectStart) {
      setSelectStart({ day, time });
      return;
    }

    // Clicking the same cell as start → cancel the start marker
    if (selectStart.day === day && selectStart.time === time) {
      setSelectStart(null);
      return;
    }

    // Different day → move start to new column
    if (selectStart.day !== day) {
      setSelectStart({ day, time });
      return;
    }

    // Same day, different time → fill range from start to end
    const times = getTimesInRange(day, selectStart.time, time);
    onAvailabilityChange((prev) => {
      const next = new Set(prev[currentUser]);
      for (const t of times) {
        next.add(slotKey(day, t));
      }
      return { ...prev, [currentUser]: next };
    });
    setSelectStart(null);
  }

  // aggregate
  const aggregate = new Map<string, number>();
  const who = new Map<string, string[]>();
  for (const d of DAYS) {
    for (const t of TIME_SLOTS) {
      const k = slotKey(d, t);
      let count = 0;
      const names: string[] = [];
      for (const u of users) {
        if (availability[u]?.has(k)) {
          count++;
          names.push(u);
        }
      }
      aggregate.set(k, count);
      who.set(k, names);
    }
  }

  function heatBg(count: number) {
    if (count === 0) return "bg-gray-100";
    const ratio = count / users.length;
    if (ratio <= 0.25) return "bg-emerald-200";
    if (ratio <= 0.5) return "bg-emerald-300";
    if (ratio <= 0.75) return "bg-emerald-400";
    return "bg-emerald-500";
  }

  const legend = (() => {
    const n = users.length;
    const items: { bg: string; label: string }[] = [
      { bg: "bg-gray-100", label: "无人" },
    ];
    if (n <= 4) {
      const colors = ["bg-emerald-200", "bg-emerald-300", "bg-emerald-400", "bg-emerald-500"];
      for (let i = 1; i <= n; i++) {
        items.push({ bg: colors[Math.min(i - 1, 3)], label: `${i}人` });
      }
    } else {
      items.push({ bg: "bg-emerald-200", label: `≤${Math.ceil(n * 0.25)}人` });
      items.push({ bg: "bg-emerald-300", label: `≤${Math.ceil(n * 0.5)}人` });
      items.push({ bg: "bg-emerald-400", label: `≤${Math.ceil(n * 0.75)}人` });
      items.push({ bg: "bg-emerald-500", label: `>${Math.ceil(n * 0.75)}人` });
    }
    return items;
  })();

  return (
    <div className="space-y-5">
      {/* Current user badge */}
      <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-100 to-purple-100 px-4 py-3 shadow-sm">
        <Users className="size-4 text-violet-500" />
        <span className="text-xs font-semibold text-violet-600">
          当前操作者：
        </span>
        <span className="rounded-lg bg-white px-3 py-0.5 text-sm font-bold text-violet-800 shadow-sm">
          {currentUser}
        </span>
      </div>

      {/* Hint */}
      {selectStart ? (
        <div className="rounded-xl bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
          🖱️ 已标记开始时间 —— 在同列点结束时间完成选择；
          点击同一格取消标记
        </div>
      ) : (
        <div className="rounded-xl bg-violet-50 px-4 py-2 text-sm text-violet-600">
          💡 点击空白格子标记起点，再在同列点击终点完成区间填充；
          点击已选中的绿色格子可单独擦除
        </div>
      )}

      {/* Scrollable editable matrix */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-gray-600">
          点击首尾选择空闲时段
        </label>
        <div className="overflow-hidden rounded-2xl border border-gray-200 shadow-inner">
          <div className="max-h-[420px] overflow-y-auto">
            <div className="grid grid-cols-[72px_repeat(3,1fr)] gap-px bg-gray-200">
              {/* Header row — sticky */}
              <div className="sticky top-0 z-10 bg-gray-100" />
              {DAYS.map((d) => (
                <div
                  key={d}
                  className="sticky top-0 z-10 bg-violet-100 py-2.5 text-center text-xs font-bold text-violet-700"
                >
                  {DAY_LABELS[d]}
                </div>
              ))}
              {/* Body */}
              {TIME_SLOTS.map((t) => (
                <>
                  <div
                    key={t}
                    className="flex items-center justify-center bg-white py-1.5 text-[11px] font-semibold text-gray-400"
                  >
                    {t}
                  </div>
                  {DAYS.map((d) => {
                    const key = slotKey(d, t);
                    const selected = userSet.has(key);
                    const isStart =
                      selectStart?.day === d && selectStart?.time === t;
                    return (
                      <button
                        key={key}
                        onClick={() => handleCellClick(d, t)}
                        className={`relative h-8 text-[10px] font-bold transition ${
                          isStart
                            ? "z-5 cursor-pointer bg-amber-300 text-amber-900 shadow-inner hover:bg-amber-400"
                            : selected
                              ? "cursor-pointer bg-emerald-300 text-emerald-900 hover:bg-red-200/60 hover:text-red-800"
                              : "cursor-pointer bg-white text-gray-300 hover:bg-violet-50"
                        }`}
                      >
                        {isStart && (
                          <span className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold tracking-wide text-amber-800">
                            ● 起点
                          </span>
                        )}
                      </button>
                    );
                  })}
                </>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Aggregate heatmap */}
      <div>
        <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-600">
          <Users className="size-4 text-violet-500" />
          所有人时间叠加热力图
        </label>
        <div className="overflow-hidden rounded-2xl border border-gray-200 shadow-inner">
          <div className="max-h-[360px] overflow-y-auto">
            <div className="grid grid-cols-[72px_repeat(3,1fr)] gap-px bg-gray-200">
              <div className="sticky top-0 z-10 bg-gray-100" />
              {DAYS.map((d) => (
                <div
                  key={d}
                  className="sticky top-0 z-10 bg-violet-100 py-2.5 text-center text-xs font-bold text-violet-700"
                >
                  {DAY_LABELS[d]}
                </div>
              ))}
              {TIME_SLOTS.map((t) => (
                <>
                  <div
                    key={t}
                    className="flex items-center justify-center bg-white py-1.5 text-[11px] font-semibold text-gray-400"
                  >
                    {t}
                  </div>
                  {DAYS.map((d) => {
                    const k = slotKey(d, t);
                    const count = aggregate.get(k) ?? 0;
                    const people = who.get(k) ?? [];
                    return (
                      <div
                        key={k}
                        className="group relative flex h-8 cursor-default items-center justify-center bg-white transition"
                      >
                        <div
                          className={`flex size-full items-center justify-center text-[11px] font-bold transition ${heatBg(count)} ${
                            count > 2 ? "text-white" : "text-gray-700"
                          }`}
                        >
                          {count > 0 && count}
                        </div>
                        {people.length > 0 && (
                          <div className="pointer-events-none absolute -top-1 left-1/2 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1.5 text-[11px] text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                            {people.join("、")}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-3 text-xs text-gray-500">
          {legend.map((item, i) => (
            <span key={i} className="flex items-center gap-1">
              <span className={`inline-block size-3 rounded ${item.bg}`} /> {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───── Tab 2: 活动大投票 ───── */

type Activity = { id: string; name: string; votes: number };

const IDEAS_BANK = [
  "小酒馆微醺",
  "围炉煮茶",
  "轰趴馆通宵",
  "公园露营飞盘",
  "天台烧烤",
  "落日飞车抓拍",
  "疯狂大富翁桌游",
  "剧本杀推理夜",
  "KTV 嗨唱",
  "温泉泡汤",
  "海边看日出",
  "DIY 手工坊",
  "密室大挑战",
  "电玩城 PK",
  "野餐 picnic",
];

let activityIdCounter = 4;

function ActivityPoll({
  activities,
  submitted,
  dislikedIds,
  onAddActivity,
  onToggleDislike,
  onSubmit,
}: {
  activities: Activity[];
  submitted: boolean;
  dislikedIds: Set<string>;
  onAddActivity: (name: string) => void;
  onToggleDislike: (id: string) => void;
  onSubmit: () => void;
}) {
  const [newName, setNewName] = useState("");

  const addActivity = useCallback(() => {
    const name = newName.trim();
    if (!name || submitted) return;
    onAddActivity(name);
    setNewName("");
  }, [newName, submitted, onAddActivity]);

  const inspireIdea = useCallback(() => {
    const available = IDEAS_BANK.filter(
      (idea) => !activities.some((a) => a.name === idea),
    );
    const pool = available.length > 0 ? available : IDEAS_BANK;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setNewName(pick);
  }, [activities]);

  const toggleDislike = useCallback((id: string) => {
    onToggleDislike(id);
  }, [onToggleDislike]);

  const submitChoices = useCallback(() => {
    onSubmit();
  }, [onSubmit]);

  const sorted = [...activities].sort((a, b) => b.votes - a.votes);
  const maxVotes = Math.max(...sorted.map((a) => a.votes), 1);

  function barGradient(votes: number) {
    if (votes === 0) return "from-emerald-300 to-emerald-400";
    if (votes === 1) return "from-yellow-400 to-amber-400";
    if (votes === 2) return "from-orange-400 to-orange-500";
    return "from-red-400 to-rose-500";
  }

  return (
    <div className="space-y-4">
      {/* Add activity row */}
      <div className="flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && newName.trim() && !submitted) addActivity();
          }}
          placeholder="输入新活动..."
          disabled={submitted}
          className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-none transition focus:border-pink-300 focus:bg-white focus:ring-2 focus:ring-pink-200/50 disabled:cursor-not-allowed disabled:opacity-40"
        />
        <button
          onClick={addActivity}
          disabled={!newName.trim() || submitted}
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-pink-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-pink-200/50 transition hover:bg-pink-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-4" />
          添加
        </button>
        <button
          onClick={inspireIdea}
          disabled={submitted}
          title="随机灵感"
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-200/50 transition hover:scale-105 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Sparkles className="size-4" />
          召唤灵感
        </button>
      </div>

      {/* Subtitle hint */}
      {!submitted && (
        <p className="text-xs font-semibold text-gray-400">
          勾选你绝对不想玩的活动（可多选），然后提交看大家的排雷结果
        </p>
      )}
      {submitted && (
        <p className="text-xs font-semibold text-orange-500">
          🔒 已锁定 — 排雷结果揭晓
        </p>
      )}

      {/* Activity list */}
      <div className="space-y-2.5">
        {sorted.map((a, idx) => {
          const isDisliked = dislikedIds.has(a.id);
          const pct = Math.round((a.votes / maxVotes) * 100);

          return (
            <div
              key={a.id}
              className={`flex items-center gap-3 rounded-2xl border-2 p-4 transition-all duration-300 ${
                submitted && a.votes > 0
                  ? "border-orange-200 bg-orange-50/50"
                  : "border-gray-100 bg-white shadow-sm hover:border-gray-200 hover:shadow-md"
              }`}
            >
              {/* Rank */}
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-sm font-bold text-gray-400">
                <span>#{idx + 1}</span>
              </div>

              {/* Name + vote info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold text-gray-800">
                    {a.name}
                  </span>
                  {submitted && (
                    <span className="shrink-0 text-xs font-bold text-gray-400">
                      {a.votes} 人不想玩
                    </span>
                  )}
                </div>

                {/* Progress bar (only visible after submit) */}
                {submitted && (
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${barGradient(a.votes)}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}

                {/* Placeholder when blind */}
                {!submitted && (
                  <div className="mt-1 flex items-center gap-1">
                    <span className="inline-flex items-center justify-center rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-400">
                      ❓ 提交后可见
                    </span>
                  </div>
                )}
              </div>

              {/* Dislike toggle button */}
              <button
                onClick={() => toggleDislike(a.id)}
                disabled={submitted}
                className={`flex shrink-0 items-center gap-1 rounded-2xl border-2 px-4 py-2.5 text-sm font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  isDisliked
                    ? "border-red-300 bg-red-50 text-red-600 shadow-red-100/50 hover:bg-red-100"
                    : "border-gray-200 bg-white text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-500"
                }`}
              >
                ❌ 不想玩这个
              </button>
            </div>
          );
        })}
      </div>

      {/* Submit button */}
      {!submitted && (
        <button
          onClick={submitChoices}
          disabled={dislikedIds.size === 0}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-400 via-orange-400 to-amber-400 px-6 py-4 text-base font-bold text-white shadow-xl shadow-red-200/50 transition hover:scale-[1.02] hover:shadow-2xl disabled:cursor-not-allowed disabled:opacity-40"
        >
          提交我的排雷选择并看结果 🚀
        </button>
      )}
    </div>
  );
}

/* ───── Tab 3: 聚会账单 AA ───── */

interface BillEntry {
  id: string;
  payer: string;
  amount: number;
  description: string;
  participants: string[];
}

interface Transfer {
  from: string;
  to: string;
  amount: number;
}

function runSettlement(bills: BillEntry[], users: string[]) {
  const paid: Record<string, number> = {};
  const share: Record<string, number> = {};
  for (const u of users) {
    paid[u] = 0;
    share[u] = 0;
  }
  for (const bill of bills) {
    paid[bill.payer] += bill.amount;
    if (bill.participants.length === 0) continue;
    const perPerson = bill.amount / bill.participants.length;
    for (const p of bill.participants) {
      share[p] += perPerson;
    }
  }
  const net: Record<string, number> = {};
  for (const u of users) {
    net[u] = Math.round((paid[u] - share[u]) * 100) / 100;
  }
  const creditors: { name: string; amount: number }[] = [];
  const debtors: { name: string; amount: number }[] = [];
  for (const [name, amt] of Object.entries(net)) {
    if (Math.abs(amt) < 0.01) continue;
    if (amt > 0) creditors.push({ name, amount: amt });
    else debtors.push({ name, amount: -amt });
  }
  creditors.sort((a, b) => a.amount - b.amount);
  debtors.sort((a, b) => b.amount - a.amount);
  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const transferAmt = Math.min(debtors[i].amount, creditors[j].amount);
    const rounded = Math.round(transferAmt * 100) / 100;
    if (rounded >= 0.01) {
      transfers.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: rounded,
      });
    }
    debtors[i].amount -= transferAmt;
    creditors[j].amount -= transferAmt;
    if (debtors[i].amount < 0.01) i++;
    if (creditors[j].amount < 0.01) j++;
  }
  return { netBalances: net, transfers };
}

let billIdCounter = 1;

function BillSplit({
  users,
  bills,
  settlement,
  netBalances,
  onBillsChange,
  onSettlementChange,
  onNetBalancesChange,
}: {
  users: string[];
  bills: BillEntry[];
  settlement: Transfer[] | null;
  netBalances: Record<string, number> | null;
  onBillsChange: React.Dispatch<React.SetStateAction<BillEntry[]>>;
  onSettlementChange: React.Dispatch<React.SetStateAction<Transfer[] | null>>;
  onNetBalancesChange: React.Dispatch<React.SetStateAction<Record<string, number> | null>>;
}) {
  const [payer, setPayer] = useState(users[0]);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [selectedParticipants, setSelectedParticipants] =
    useState<string[]>([...users]);
  const [showPayerDropdown, setShowPayerDropdown] = useState(false);
  const [hasCalculated, setHasCalculated] = useState(false);

  const addBill = () => {
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt <= 0 || !description.trim()) return;
    if (selectedParticipants.length === 0) return;
    const newItem: BillEntry = {
      id: String(billIdCounter++),
      payer,
      amount: amt,
      description: description.trim(),
      participants: [...selectedParticipants],
    };
    const updated = [...bills, newItem];
    onBillsChange(updated);
    setAmount("");
    setDescription("");
    setSelectedParticipants([...users]);
    if (hasCalculated) {
      const result = runSettlement(updated, users);
      onNetBalancesChange(result.netBalances);
      onSettlementChange(result.transfers);
    } else {
      onSettlementChange(null);
      onNetBalancesChange(null);
    }
  };

  const toggleParticipant = (name: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(name)
        ? prev.filter((n) => n !== name)
        : [...prev, name],
    );
  };

  const deleteBill = (id: string) => {
    const updated = bills.filter((b) => b.id !== id);
    onBillsChange(updated);
    if (hasCalculated) {
      if (updated.length === 0) {
        onSettlementChange(null);
        onNetBalancesChange(null);
      } else {
        const result = runSettlement(updated, users);
        onNetBalancesChange(result.netBalances);
        onSettlementChange(result.transfers);
      }
    }
  };

  const calculate = () => {
    if (bills.length === 0) return;
    const result = runSettlement(bills, users);
    onNetBalancesChange(result.netBalances);
    onSettlementChange(result.transfers);
    setHasCalculated(true);
  };

  const totalAmount = bills.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="space-y-5">
      {/* ── Input Form ── */}
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
        <h4 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-emerald-700">
          <Receipt className="size-4" />
          添加账目
        </h4>
        <div className="space-y-3">
          {/* Payer */}
          <div className="relative">
            <label className="mb-1 text-xs font-semibold text-gray-500">
              谁付了钱
            </label>
            <button
              onClick={() => setShowPayerDropdown(!showPayerDropdown)}
              className="flex w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 transition hover:border-emerald-300"
            >
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                  payer === "张三"
                    ? "bg-yellow-400"
                    : payer === "李四"
                      ? "bg-pink-400"
                      : payer === "王五"
                        ? "bg-violet-400"
                        : "bg-emerald-400"
                }`}
              >
                {payer[0]}
              </span>
              {payer}
              <span className="ml-auto text-xs text-gray-400">▼</span>
            </button>
            {showPayerDropdown && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowPayerDropdown(false)}
                />
                <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
{users.map((u) => (
                    <button
                      key={u}
                      onClick={() => {
                        setPayer(u);
                        setShowPayerDropdown(false);
                      }}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition hover:bg-emerald-50 ${
                        u === payer
                          ? "font-bold text-emerald-600"
                          : "text-gray-700"
                      }`}
                    >
                      {u === payer && (
                        <Check className="size-4 text-emerald-500" />
                      )}
                      {u !== payer && <span className="w-4" />}
                      {u}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Amount + Description */}
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="mb-1 text-xs font-semibold text-gray-500">
                消费总金额
              </label>
              <div className="flex items-center rounded-xl border border-gray-200 bg-white px-3 transition focus-within:border-emerald-300 focus-within:ring-2 focus-within:ring-emerald-200/50">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full py-2 text-sm outline-none"
                />
                <span className="text-sm font-medium text-gray-400">元</span>
              </div>
            </div>
            <div className="flex-[2]">
              <label className="mb-1 text-xs font-semibold text-gray-500">
                费用描述
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addBill()}
                placeholder="如：晚餐火锅"
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-200/50"
              />
            </div>
          </div>

          {/* Participants */}
          <div>
            <label className="mb-1.5 text-xs font-semibold text-gray-500">
              谁来平摊
            </label>
            <div className="flex flex-wrap gap-2">
              {users.map((u) => {
                const checked = selectedParticipants.includes(u);
                return (
                  <button
                    key={u}
                    onClick={() => toggleParticipant(u)}
                    className={`flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-semibold transition ${
                      checked
                        ? "border-emerald-400 bg-emerald-100 text-emerald-700"
                        : "border-gray-200 bg-white text-gray-400 hover:border-gray-300"
                    }`}
                  >
                    <span
                      className={`flex size-5 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                        checked ? "bg-emerald-500" : "bg-gray-300"
                      }`}
                    >
                      {checked ? "✓" : ""}
                    </span>
                    {u}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            onClick={addBill}
            disabled={
              !amount ||
              isNaN(parseFloat(amount)) ||
              parseFloat(amount) <= 0 ||
              !description.trim() ||
              selectedParticipants.length === 0
            }
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-200/50 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="size-4" />
            添加账目
          </button>
        </div>
      </div>

      {/* ── Bill List ── */}
      {bills.length > 0 && (
        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-gray-600">
            <Receipt className="size-4 text-emerald-500" />
            账目明细
            <span className="ml-auto text-xs font-normal text-gray-400">
              总计 {totalAmount.toFixed(2)} 元
            </span>
          </h4>
          <div className="space-y-2">
            {bills.map((bill) => (
              <div
                key={bill.id}
                className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
                  <DollarSign className="size-5 text-emerald-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-800">
                    {bill.description}
                  </p>
                  <p className="text-xs text-gray-400">
                    <span className="font-medium text-emerald-600">
                      {bill.payer}
                    </span>
                    {" · "}
                    {bill.participants.length}人平摊
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="text-base font-extrabold text-gray-800">
                      {bill.amount.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-gray-400">元</p>
                  </div>
                  <button
                    onClick={() => deleteBill(bill.id)}
                    className="rounded-lg p-2 text-rose-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    title="删除此账目"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Settlement ── */}
      {bills.length > 0 && (
        <>
          <button
            onClick={calculate}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 px-6 py-4 text-base font-bold text-white shadow-xl shadow-emerald-200/50 transition hover:scale-[1.02] hover:shadow-2xl"
          >
            <DollarSign className="size-6" />
            一键智能结算
          </button>

          {netBalances && (
            <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
              <h4 className="mb-3 text-sm font-bold text-gray-600">
                每人净差额
              </h4>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {users.map((u) => {
                  const net = netBalances[u];
                  const colorIdx = users.indexOf(u);
                  const avatarColors = [
                    "bg-yellow-400",
                    "bg-pink-400",
                    "bg-violet-400",
                    "bg-emerald-400",
                  ];
                  return (
                    <div
                      key={u}
                      className="flex flex-col items-center rounded-xl bg-gray-50 py-3"
                    >
                      <span
                        className={`mb-1 flex size-8 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm ${avatarColors[colorIdx]}`}
                      >
                        {u[0]}
                      </span>
                      <span className="text-xs font-semibold text-gray-600">
                        {u}
                      </span>
                      <span
                        className={`text-lg font-extrabold ${
                          net > 0.01
                            ? "text-emerald-600"
                            : net < -0.01
                              ? "text-red-500"
                              : "text-gray-400"
                        }`}
                      >
                        {net > 0 ? "+" : ""}
                        {net.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {settlement && settlement.length > 0 && (
            <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 shadow-lg">
              <h4 className="mb-4 flex items-center gap-1.5 text-sm font-bold text-emerald-800">
                <ArrowRight className="size-4" />
                最精简转账方案
              </h4>
              <div className="space-y-3">
                {settlement.map((t, idx) => {
                  const fromIdx = users.indexOf(t.from);
                  const toIdx = users.indexOf(t.to);
                  const fromColors = [
                    "bg-yellow-400",
                    "bg-pink-400",
                    "bg-violet-400",
                    "bg-emerald-400",
                  ];
                  const toColors = [
                    "bg-yellow-400",
                    "bg-pink-400",
                    "bg-violet-400",
                    "bg-emerald-400",
                  ];
                  return (
                    <div
                      key={idx}
                      className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-md"
                    >
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-sm ${fromColors[fromIdx]}`}
                      >
                        {t.from[0]}
                      </span>
                      <span className="truncate text-sm font-bold text-gray-800">
                        {t.from}
                      </span>
                      <div className="flex shrink-0 items-center gap-1 text-emerald-500">
                        <ArrowRight className="size-5" />
                      </div>
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-sm ${toColors[toIdx]}`}
                      >
                        {t.to[0]}
                      </span>
                      <span className="truncate text-sm font-bold text-gray-800">
                        {t.to}
                      </span>
                      <span className="ml-auto shrink-0 rounded-xl bg-emerald-100 px-3 py-1 text-base font-extrabold text-emerald-700">
                        {t.amount.toFixed(2)} 元
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {settlement && settlement.length === 0 && (
            <div className="rounded-2xl bg-emerald-50 py-5 text-center">
              <p className="text-sm font-bold text-emerald-700">
                🎉 账目已结清，无需额外转账！
              </p>
            </div>
          )}
        </>
      )}

      {bills.length === 0 && (
        <div className="py-8 text-center text-sm text-gray-400">
          暂无账目，在上方添加一笔吧 ✏️
        </div>
      )}
    </div>
  );
}

/* ───── Home 页面 ───── */

const AVATAR_COLORS = [
  "bg-yellow-400 text-yellow-900",
  "bg-pink-400 text-pink-900",
  "bg-violet-400 text-violet-900",
  "bg-emerald-400 text-emerald-900",
  "bg-blue-400 text-blue-900",
  "bg-orange-400 text-orange-900",
  "bg-cyan-400 text-cyan-900",
  "bg-rose-400 text-rose-900",
];

function avatarColor(index: number) {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}

/* ───── Home ───── */

export default function Home() {
  const [view, setView] = useState<"lobby" | "room">("lobby");
  const [roomCode, setRoomCode] = useState("");
  const [users, setUsers] = useState([...INITIAL_USERS]);
  const [activeTab, setActiveTab] = useState<TabId>("heatmap");
  const [lobbyMode, setLobbyMode] = useState<"none" | "create" | "join">(
    "none",
  );
  const [generatedCode, setGeneratedCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [joinNickname, setJoinNickname] = useState("");
  const [currentUser, setCurrentUser] = useState("");

  // ── Tab 1: availability ──
  const [availability, setAvailability] = useState<
    Record<string, Set<string>>
  >(() => {
    const init: Record<string, Set<string>> = {};
    for (const u of users) init[u] = new Set();
    return init;
  });

  // ── Tab 2: poll state ──
  const [activities, setActivities] = useState<Activity[]>(INITIAL_ACTIVITIES);
  const [submitted, setSubmitted] = useState(false);
  const [dislikedIds, setDislikedIds] = useState<Set<string>>(new Set());

  const handleAddActivity = useCallback((name: string) => {
    setActivities((prev) => [
      ...prev,
      { id: String(activityIdCounter++), name, votes: 0 },
    ]);
  }, []);

  const handleToggleDislike = useCallback((id: string) => {
    setDislikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSubmitChoices = useCallback(() => {
    setActivities((prev) =>
      prev.map((a) =>
        dislikedIds.has(a.id) ? { ...a, votes: a.votes + 1 } : a,
      ),
    );
    setSubmitted(true);
  }, [dislikedIds]);

  // ── Tab 3: bill state ──
  const [bills, setBills] = useState<BillEntry[]>([]);
  const [settlement, setSettlement] = useState<Transfer[] | null>(null);
  const [netBalances, setNetBalances] = useState<Record<string, number> | null>(
    null,
  );

  const enterRoom = (code: string, nick: string) => {
    setRoomCode(code);
    setUsers((prev) => [...prev, nick]);
    setAvailability((prev) => {
      if (prev[nick]) return prev;
      return { ...prev, [nick]: new Set() };
    });
    setCurrentUser(nick);
    setActiveTab("heatmap");
    setView("room");
  };

  const handleCreate = () => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedCode(code);
    setNickname("");
    setLobbyMode("create");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `juheimatong.com/room/${generatedCode}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // ── Lobby ──
  if (view === "lobby") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-pink-50 to-violet-100">
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <h1 className="bg-gradient-to-r from-pink-500 via-purple-500 to-yellow-500 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent">
            🎉 聚会不能停！
          </h1>
          <p className="mt-3 text-sm text-gray-500">
            和朋友们一起规划完美聚会
          </p>

          <div className="mt-10 space-y-4">
            <button
              onClick={handleCreate}
              className="group w-full rounded-2xl bg-gradient-to-br from-pink-400 via-pink-500 to-purple-500 p-5 text-left text-white shadow-xl shadow-pink-200/50 transition hover:scale-[1.02] hover:shadow-2xl"
            >
              <span className="text-2xl">📦</span>
              <p className="mt-1 text-lg font-extrabold">创建新房间</p>
              <p className="text-sm text-white/70">
                生成专属房间，邀请好友加入
              </p>
            </button>

            <button
              onClick={() => {
                setJoinCode("");
                setJoinNickname("");
                setLobbyMode("join");
              }}
              className="group w-full rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 p-5 text-left text-white shadow-xl shadow-amber-200/50 transition hover:scale-[1.02] hover:shadow-2xl"
            >
              <span className="text-2xl">🔑</span>
              <p className="mt-1 text-lg font-extrabold">进入已有房间</p>
              <p className="text-sm text-white/70">
                输入房间号，加入朋友的派对
              </p>
            </button>
          </div>

          {/* Create room panel */}
          {lobbyMode === "create" && (
            <div className="mt-8 animate-[fadeIn_0.3s_ease-out] rounded-2xl bg-white p-6 shadow-xl shadow-black/5 ring-1 ring-black/5">
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-500">
                  你的房间号
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="rounded-xl bg-gradient-to-br from-pink-100 to-purple-100 px-4 py-3 font-mono text-2xl font-extrabold tracking-widest text-purple-700">
                    {generatedCode}
                  </span>
                  <button
                    onClick={handleCopy}
                    className="flex shrink-0 items-center gap-1 rounded-xl bg-purple-500 px-3 py-3 text-sm font-bold text-white shadow-md transition hover:bg-purple-600"
                  >
                    {copied ? "✓ 已复制" : "📋 复制"}
                  </button>
                </div>
                <p className="mt-1.5 break-all text-left text-xs text-gray-400">
                  juheimatong.com/room/{generatedCode}
                </p>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <label className="mb-1 block text-left text-xs font-semibold text-gray-500">
                  我的昵称
                </label>
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && nickname.trim()) {
                      enterRoom(generatedCode, nickname.trim());
                    }
                  }}
                  placeholder="输入你的昵称..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-none transition focus:border-purple-300 focus:bg-white focus:ring-2 focus:ring-purple-200/50"
                />
                <button
                  onClick={() => {
                    if (nickname.trim()) {
                      enterRoom(generatedCode, nickname.trim());
                    }
                  }}
                  disabled={!nickname.trim()}
                  className="mt-3 w-full rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-purple-200/50 transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  确认昵称并开启派对 🎉
                </button>
              </div>
            </div>
          )}

          {/* Join room panel */}
          {lobbyMode === "join" && (
            <div className="mt-8 animate-[fadeIn_0.3s_ease-out] rounded-2xl bg-white p-6 shadow-xl shadow-black/5 ring-1 ring-black/5">
              <label className="mb-1 block text-left text-xs font-semibold text-gray-500">
                6 位房间号
              </label>
              <input
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="输入房间号"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-lg font-mono font-extrabold tracking-widest outline-none transition focus:border-amber-300 focus:bg-white focus:ring-2 focus:ring-amber-200/50"
              />

              <label className="mb-1 mt-3 block text-left text-xs font-semibold text-gray-500">
                我的昵称
              </label>
              <input
                value={joinNickname}
                onChange={(e) => setJoinNickname(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && joinCode.trim() && joinNickname.trim()) {
                    enterRoom(joinCode.trim(), joinNickname.trim());
                  }
                }}
                placeholder="输入你的昵称..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-none transition focus:border-amber-300 focus:bg-white focus:ring-2 focus:ring-amber-200/50"
              />

              <button
                onClick={() => {
                  if (joinCode.trim() && joinNickname.trim()) {
                    enterRoom(joinCode.trim(), joinNickname.trim());
                  }
                }}
                disabled={!joinCode.trim() || !joinNickname.trim()}
                className="mt-4 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-amber-200/50 transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40"
              >
                加入派对 🎉
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Room ──
  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-pink-50 to-violet-100">
      <div className="mx-auto max-w-2xl px-4 py-10">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2">
            <h1 className="bg-gradient-to-r from-pink-500 via-purple-500 to-yellow-500 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent">
              🎉 聚会不能停！
            </h1>
          </div>
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-100 to-purple-100 px-3 py-1 text-xs font-bold text-purple-700 shadow-sm">
              🏠 房间号：{roomCode}
            </span>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    `juheimatong.com/room/${roomCode}`,
                  );
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }
              }}
              className="inline-flex items-center gap-1 rounded-full bg-purple-500 px-3 py-1 text-xs font-bold text-white shadow-sm transition hover:bg-purple-600"
            >
              {copied ? "✓ 已复制" : "📋 复制链接"}
            </button>
          </div>
          <p className="mt-3 text-sm text-gray-500">
            参与成员：
            <span className="font-medium text-gray-700">
              {users.join("、")}
            </span>
          </p>
        </div>

        {/* Tab Bar */}
        <div className="mb-6 grid grid-cols-3 gap-2 rounded-2xl bg-white/70 p-1.5 shadow-lg shadow-black/5 backdrop-blur-sm">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-300 ${
                  isActive
                    ? `${tab.color} bg-white shadow-md shadow-black/5`
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                <tab.icon className="size-5" />
                <span className="hidden sm:inline">{tab.label}</span>
                {isActive && (
                  <span
                    className={`absolute -bottom-1.5 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full ${tab.activeColor}`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Tab Panel */}
        <div className="rounded-2xl bg-white p-6 shadow-xl shadow-black/5 ring-1 ring-black/5 transition-all duration-500">
          {activeTab === "heatmap" && (
            <TimeHeatmap
              users={users}
              currentUser={currentUser}
              availability={availability}
              onAvailabilityChange={setAvailability}
            />
          )}
          {activeTab === "poll" && (
            <ActivityPoll
              activities={activities}
              submitted={submitted}
              dislikedIds={dislikedIds}
              onAddActivity={handleAddActivity}
              onToggleDislike={handleToggleDislike}
              onSubmit={handleSubmitChoices}
            />
          )}
          {activeTab === "bill" && (
            <BillSplit
              users={users}
              bills={bills}
              settlement={settlement}
              netBalances={netBalances}
              onBillsChange={setBills}
              onSettlementChange={setSettlement}
              onNetBalancesChange={setNetBalances}
            />
          )}
        </div>

        {/* Users avatars */}
        <div className="mt-6 flex items-center justify-center gap-3">
          {users.map((name, idx) => (
            <div
              key={name}
              className={`flex size-10 items-center justify-center rounded-full text-sm font-bold shadow-md ${avatarColor(idx)}`}
              title={name}
            >
              {name[0]}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
