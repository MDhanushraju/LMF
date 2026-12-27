import { useState } from 'react';
import { Utensils, Plus, Droplets, Share2, History, Flame } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useMemberScope } from '../../hooks/useMemberScope';
import type { NutritionLogRecord } from '../../types';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

type NutTab = 'plan' | 'tracker' | 'summary' | 'history';

export function MemberNutrition() {
  const { db, addNutritionLog, toggleNutritionShare, updateWaterIntake } = useGms();
  const { memberId, myDietPlan, myNutritionLogs } = useMemberScope();
  const [tab, setTab] = useState<NutTab>('plan');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    mealType: 'Evening Snack' as NutritionLogRecord['mealType'],
    foodName: '',
    quantity: '1 bowl',
    estCalories: '250',
    estProteinG: '12',
    estCarbsG: '30',
    estFatG: '8',
    sharedWithTrainer: true,
  });

  const today = todayIso();
  const todayLogs = myNutritionLogs.filter((l) => l.date === today);
  const totals = todayLogs.reduce(
    (acc, l) => ({
      cal: acc.cal + l.estCalories,
      pro: acc.pro + l.estProteinG,
      carb: acc.carb + l.estCarbsG,
      fat: acc.fat + l.estFatG,
    }),
    { cal: 0, pro: 0, carb: 0, fat: 0 }
  );
  const waterLiters = (db.waterIntakeLogs ?? []).find((w) => w.memberId === memberId && w.date === today)?.liters ?? 0;
  const targetCal = myDietPlan?.dailyCalorieTarget ?? 2200;
  const targetPro = myDietPlan?.dailyProteinG ?? 130;
  const targetCarbs = myDietPlan?.dailyCarbsG ?? 250;
  const targetFat = myDietPlan?.dailyFatG ?? 70;
  const targetWater = myDietPlan?.waterTargetLiters ?? 3.5;

  const pct = (v: number, t: number) => Math.min(100, Math.round((v / Math.max(1, t)) * 100));

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Fuel & Recovery"
        title="Nutrition"
        subtitle="Indian-friendly diet guidance, estimated meal logging, and hydration tracking. Values are estimates — not medical nutrition advice."
        actions={<button type="button" onClick={() => setOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Log Meal</button>}
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<NutTab>
          layoutId="member-nut-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'My Diet Plan', value: 'plan', icon: <Utensils className="h-4 w-4" /> },
            { label: 'Food Tracker', value: 'tracker', icon: <Plus className="h-4 w-4" /> },
            { label: 'Daily Summary', value: 'summary', icon: <Flame className="h-4 w-4" /> },
            { label: 'Diet History', value: 'history', icon: <History className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'plan' && (
        !myDietPlan ? (
          <SectionCard><div className="py-10 text-center text-[#8E8E93]">No trainer-approved diet plan assigned yet.</div></SectionCard>
        ) : (
          <SectionCard title={myDietPlan.title} subtitle={`Daily Est. Target: ${myDietPlan.dailyCalorieTarget} kcal · P ${myDietPlan.dailyProteinG}g / C ${myDietPlan.dailyCarbsG}g / F ${myDietPlan.dailyFatG}g`} action={<StatusBadge label="Trainer Approved" tone="green" />}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myDietPlan.meals.map((m, i) => (
                <div key={i} className="gms-well rounded-xl p-4 space-y-2">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-semibold text-white text-[15.5px]">{m.mealType} <span className="text-[12px] text-[#8E8E93]">· {m.timing}</span></span>
                    <StatusBadge label={m.preference} tone={m.preference === 'Vegetarian' || m.preference === 'Vegan' ? 'green' : 'amber'} />
                  </div>
                  <div className="text-[13.5px] text-[#D4D4D8]">{m.foods}</div>
                  <div className="text-[12px] text-[#8E8E93]">{m.region} · {m.portion} · Est. {m.estCalories} kcal ({m.estProteinG}g protein)</div>
                </div>
              ))}
            </div>
          </SectionCard>
        )
      )}

      {tab === 'tracker' && (
        <SectionCard title="Today's Food Log" subtitle={`Estimated calories today: ${totals.cal} kcal`}>
          {todayLogs.length === 0 ? (
            <div className="py-8 text-center text-[#8E8E93]">No meals logged today. Click <strong>Log Meal</strong> to track your intake.</div>
          ) : (
            <div className="space-y-3">
              {todayLogs.map((l) => (
                <div key={l.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white">{l.foodName} <span className="text-[12px] text-[#8E8E93]">· {l.mealType} ({l.time})</span></div>
                    <div className="text-[12.5px] text-[#A0A0A0]">{l.quantity} · Est. {l.estCalories} kcal · P {l.estProteinG}g / C {l.estCarbsG}g / F {l.estFatG}g</div>
                  </div>
                  <button type="button" onClick={() => toggleNutritionShare(l.id)} className={`h-8 px-3 rounded-lg border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${l.sharedWithTrainer ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-white/[0.04] border-white/10 text-[#A0A0A0]'}`}>
                    <Share2 className="h-3.5 w-3.5" /> {l.sharedWithTrainer ? 'Shared with Trainer' : 'Private'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'summary' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <SectionCard title="Daily Macros (Estimated)" className="xl:col-span-7">
            <div className="space-y-4">
              {([
                ['Calories', totals.cal, targetCal, 'kcal', '#E32636'],
                ['Protein', totals.pro, targetPro, 'g', '#10B981'],
                ['Carbohydrates', totals.carb, targetCarbs, 'g', '#38BDF8'],
                ['Fat', totals.fat, targetFat, 'g', '#F59E0B'],
              ] as const).map(([label, val, tgt, unit, color]) => (
                <div key={label} className="space-y-1.5">
                  <div className="flex justify-between text-[13.5px]">
                    <span className="font-medium text-white">{label}</span>
                    <span className="text-[#A0A0A0] tabular-nums">{val} / {tgt} {unit}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct(val, tgt)}%`, backgroundColor: color }} />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Water Intake Tracker" className="xl:col-span-5" action={<Droplets className="h-5 w-5 text-sky-400" />}>
            <div className="text-center space-y-4 py-2">
              <div className="text-[42px] font-bold text-white tabular-nums">{waterLiters.toFixed(1)} L</div>
              <div className="text-[13px] text-[#8E8E93]">Daily target: {targetWater} L ({pct(waterLiters, targetWater)}%)</div>
              <div className="h-3 rounded-full bg-white/[0.08] overflow-hidden"><div className="h-full bg-sky-400" style={{ width: `${pct(waterLiters, targetWater)}%` }} /></div>
              <div className="flex justify-center gap-2.5 pt-2">
                <button type="button" onClick={() => updateWaterIntake(memberId, today, waterLiters - 0.5)} className={btnSecondaryCls}>− 0.5 L</button>
                <button type="button" onClick={() => updateWaterIntake(memberId, today, waterLiters + 0.5)} className={btnPrimaryCls}>+ 0.5 L</button>
              </div>
            </div>
          </SectionCard>
        </div>
      )}

      {tab === 'history' && (
        <SectionCard title="Meal Log History">
          {myNutritionLogs.length === 0 ? (
            <div className="py-8 text-center text-[#8E8E93]">No logged meals yet.</div>
          ) : (
            <div className="space-y-2.5">
              {myNutritionLogs.map((l) => (
                <div key={l.id} className="gms-well rounded-xl px-4 py-3 flex justify-between items-center gap-3">
                  <div>
                    <div className="font-semibold text-white">{l.foodName}</div>
                    <div className="text-[12px] text-[#8E8E93]">{formatDateDMY(l.date)} · {l.mealType} · {l.quantity}</div>
                  </div>
                  <div className="text-[13.5px] font-semibold text-white tabular-nums">~{l.estCalories} kcal</div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      <Modal open={open} title="Log Meal (Estimated Values)" onClose={() => setOpen(false)} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addNutritionLog({
              memberId, date: today, time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
              mealType: form.mealType, foodName: form.foodName, quantity: form.quantity,
              estCalories: Number(form.estCalories) || 0, estProteinG: Number(form.estProteinG) || 0,
              estCarbsG: Number(form.estCarbsG) || 0, estFatG: Number(form.estFatG) || 0,
              sharedWithTrainer: form.sharedWithTrainer,
            });
            setOpen(false);
            setForm({ ...form, foodName: '' });
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Meal Type"><select className={selectCls} value={form.mealType} onChange={(e) => setForm({ ...form, mealType: e.target.value as NutritionLogRecord['mealType'] })}><option>Breakfast</option><option>Lunch</option><option>Evening Snack</option><option>Dinner</option></select></Field>
            <Field label="Quantity"><input required className={inputCls} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></Field>
          </div>
          <Field label="Food Name"><input required className={inputCls} placeholder="e.g., Idli Sambar & Eggs" value={form.foodName} onChange={(e) => setForm({ ...form, foodName: e.target.value })} /></Field>
          <div className="grid grid-cols-4 gap-2">
            <Field label="kcal"><input type="number" className={inputCls} value={form.estCalories} onChange={(e) => setForm({ ...form, estCalories: e.target.value })} /></Field>
            <Field label="Pro (g)"><input type="number" className={inputCls} value={form.estProteinG} onChange={(e) => setForm({ ...form, estProteinG: e.target.value })} /></Field>
            <Field label="Carb (g)"><input type="number" className={inputCls} value={form.estCarbsG} onChange={(e) => setForm({ ...form, estCarbsG: e.target.value })} /></Field>
            <Field label="Fat (g)"><input type="number" className={inputCls} value={form.estFatG} onChange={(e) => setForm({ ...form, estFatG: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Meal</button></div>
        </form>
      </Modal>
    </div>
  );
}
