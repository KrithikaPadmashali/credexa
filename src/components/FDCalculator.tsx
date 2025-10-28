import { useState, useMemo } from 'react';
// chart libs are optional; if not installed the app will still compile but charts won't render.
// @ts-ignore: optional dependency
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// Helper functions
import { Landmark, TrendingUp, Calendar, Percent } from 'lucide-react';
import styles from './FDCalculator.module.css';

// Chart libraries are registered dynamically at runtime when available.

// Helper functions
function compoundMaturity(P: number, rPct: number, n: number, t: number) {
  const r = rPct / 100;
  return P * Math.pow(1 + r / n, n * t);
}

function simpleMaturity(P: number, rPct: number, t: number) {
  const r = rPct / 100;
  return P + P * r * t;
}

function calculateApy(rPct: number, n: number) {
  const r = rPct / 100;
  return (Math.pow(1 + r / n, n) - 1) * 100;
}

export default function FDCalculator({ lang = 'EN' }: { lang?: string }) {
  const t = {
    EN: {
      calcReturns: 'Calculate Your Returns',
      principal: 'Principal Amount',
      principalPlaceholder: 'Enter principal amount',
      baseRate: 'Base Interest Rate (%)',
      custCat1: 'Customer Category 1',
      custCat2: 'Customer Category 2',
      additionalRate: 'Total Additional Rate',
      clipped: 'Capped at 2%',
      interestType: 'Interest Type',
      compound: 'Compound Interest',
      simple: 'Simple Interest',
      frequency: 'Compounding Frequency',
      tenure: 'Tenure',
      years: 'Years',
      months: 'Months',
      days: 'Days',
      summary: 'Maturity Summary',
      maturityValue: 'Maturity Value (M)',
      interestEarned: 'Interest Earned',
      maturityDate: 'Maturity Date',
      apy: 'Annual Percentage Yield (APY)',
      distribution: 'Investment Distribution',
      principalLabel: 'Principal',
      interestLabel: 'Interest',
      total: 'Total',
      projection: 'Year-wise Growth Projection',
      totalValueLabel: 'Total Value',
      none: 'None',
      senior: 'Senior Citizen (+1%)',
      employee: 'Employee (+1.5%)',
      silver: 'Silver (+0.5%)',
      gold: 'Gold (+1%)',
      platinum: 'Platinum (+1.5%)',
      daily: 'Daily (365x)',
      monthly: 'Monthly (12x)',
      quarterly: 'Quarterly (4x)',
      semiAnnual: 'Semi-Annual (2x)',
      annual: 'Annual (1x)',
    },
    JA: {
      calcReturns: 'リターンを計算する',
      principal: '元本',
      principalPlaceholder: '元本を入力してください',
      baseRate: '基本金利 (%)',
      custCat1: '顧客カテゴリ 1',
      custCat2: '顧客カテゴリ 2',
      additionalRate: '追加金利合計',
      clipped: '最大2%まで',
      interestType: '利息タイプ',
      compound: '複利',
      simple: '単利',
      frequency: '複利計算頻度',
      tenure: '期間',
      years: '年',
      months: '月',
      days: '日',
      summary: '満期概要',
      maturityValue: '満期金額 (M)',
      interestEarned: '受取利息',
      maturityDate: '満期日',
      apy: '年利回り (APY)',
      distribution: '投資配分',
      principalLabel: '元本',
      interestLabel: '利息',
      total: '合計',
      projection: '年次成長予測',
      totalValueLabel: '合計金額',
      none: 'なし',
      senior: 'シニア市民 (+1%)',
      employee: '従業員 (+1.5%)',
      silver: 'シルバー (+0.5%)',
      gold: 'ゴールド (+1%)',
      platinum: 'プラチナ (+1.5%)',
      daily: '毎日 (365回)',
      monthly: '毎月 (12回)',
      quarterly: '四半期ごと (4回)',
      semiAnnual: '年2回 (2回)',
      annual: '年1回 (1回)',
    },
  };

  const L = (t as any)[lang] || t.EN;

  // No external chart libraries required — lightweight visualizations are implemented with CSS/SVG-like styles

  // State
  const [principal, setPrincipal] = useState<string>('100000');
  const [baseRate, setBaseRate] = useState<number>(6.5);
  const [tenure, setTenure] = useState<number>(5);
  const [tenureUnit, setTenureUnit] = useState<string>('Years');
  const [interestType, setInterestType] = useState<string>('Compound');
  const [frequency, setFrequency] = useState<string>('Quarterly');
  const [customerCategory1, setCustomerCategory1] = useState<string>('None');
  const [customerCategory2, setCustomerCategory2] = useState<string>('None');

  const categoryOptions = useMemo(
    () => [
      { value: 'None', label: L.none, bonus: 0 },
      { value: 'Senior Citizen', label: L.senior, bonus: 1.0 },
      { value: 'Employee', label: L.employee, bonus: 1.5 },
      { value: 'Silver', label: L.silver, bonus: 0.5 },
      { value: 'Gold', label: L.gold, bonus: 1.0 },
      { value: 'Platinum', label: L.platinum, bonus: 1.5 },
    ],
    [L]
  );

  const categoryBonusMap = useMemo(() => {
    return categoryOptions.reduce((acc: any, cat: any) => {
      acc[cat.value] = cat.bonus;
      return acc;
    }, {});
  }, [categoryOptions]);

  const calculations = useMemo(() => {
    const tInYears =
      tenureUnit === 'Years' ? Number(tenure) : tenureUnit === 'Months' ? Number(tenure) / 12 : Number(tenure) / 365;

    const bonus1 = categoryBonusMap[customerCategory1] || 0;
    const bonus2 = categoryBonusMap[customerCategory2] || 0;

    const maxBonus = 2.0;
    const totalAdditionalRate = Math.min(bonus1 + bonus2, maxBonus);
    const totalRate = Number(baseRate) + totalAdditionalRate;

    const nMap: any = {
      Daily: 365,
      Monthly: 12,
      Quarterly: 4,
      'Semi-Annual': 2,
      Annual: 1,
    };
    const n = nMap[frequency] || 4;

    let maturity = 0;
    let interest = 0;
    const numPrincipal = Number(principal) || 0;
    if (interestType === 'Compound') {
      maturity = compoundMaturity(numPrincipal, totalRate, n, tInYears);
    } else {
      maturity = simpleMaturity(numPrincipal, totalRate, tInYears);
    }
    interest = maturity - numPrincipal;

    const apy = interestType === 'Compound' ? calculateApy(totalRate, n) : totalRate;

    const today = new Date();
    const maturityDate = new Date(today);

    if (tenureUnit === 'Years') {
      maturityDate.setFullYear(maturityDate.getFullYear() + Number(tenure));
    } else if (tenureUnit === 'Months') {
      maturityDate.setMonth(maturityDate.getMonth() + Number(tenure));
    } else {
      maturityDate.setDate(maturityDate.getDate() + Number(tenure));
    }

    const formattedMaturityDate = maturityDate.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const barLabels: string[] = [];
    const barValues: number[] = [];
    const numYears = Math.max(1, Math.ceil(tInYears));

    for (let year = 1; year <= numYears; year++) {
      barLabels.push(`${L.years} ${year}`);
      let yearEndValue = 0;
      if (interestType === 'Compound') {
        yearEndValue = compoundMaturity(numPrincipal, totalRate, n, year);
      } else {
        yearEndValue = simpleMaturity(numPrincipal, totalRate, year);
      }
      barValues.push(yearEndValue);
    }

    return {
      tInYears,
      totalAdditionalRate,
      totalRate,
      maturity,
      interest,
      apy,
      formattedMaturityDate,
      barLabels,
      barValues,
    };
  }, [
    principal,
    baseRate,
    tenure,
    tenureUnit,
    interestType,
    frequency,
    customerCategory1,
    customerCategory2,
    categoryBonusMap,
    L,
  ]);

  const formatCurrency = (value: number | string) => {
    const numValue = Number(value) || 0;
    return `₹${numValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  };

  const donutData = {
    labels: [L.principalLabel, L.interestLabel],
    datasets: [
      {
        data: [Number(principal) || 0, calculations.interest],
        backgroundColor: ['#7C3AED', '#4FC3DC'],
        borderColor: '#0a0118',
        borderWidth: 2,
      },
    ],
  };

  const donutOptions: any = {
    responsive: true,
    cutout: '70%',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            return `${context.label}: ${formatCurrency(context.parsed)}`;
          },
        },
      },
    },
  };

  const barData = {
    labels: calculations.barLabels,
    datasets: [
      {
        label: L.totalValueLabel,
        data: calculations.barValues,
        backgroundColor: '#4FC3DC',
        borderRadius: 4,
      },
    ],
  };

  const barOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const val = context.parsed?.y ?? context.parsed;
            return `${L.totalValueLabel}: ${formatCurrency(val)}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
      },
      y: {
        grid: {
          borderDash: [2, 2],
        },
        ticks: {
          callback: (value: any) => {
            const n = Number(value) || 0;
            return n >= 100000 ? `${n / 100000}L` : `${n / 1000}K`;
          },
        },
      },
    },
  };


  return (
    <div className={styles.wrapper}>
      <div className={styles.container}>
        <div className={styles.card}>
          <h2 className={styles.sectionHeader}>{L.calcReturns}</h2>

          <div className={styles.inputGroup}>
            <div>
              <label className={styles.label}>{L.principal} *</label>
              <input
                type="number"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                placeholder={L.principalPlaceholder}
                className={styles.input}
              />
            </div>

            <div>
              <label className={styles.label}>{L.baseRate}</label>
              <input
                type="number"
                step="0.1"
                value={baseRate}
                onChange={(e) => setBaseRate(Number(e.target.value))}
                className={styles.input}
              />
            </div>

            <div>
              <label className={styles.label}>{L.custCat1}</label>
              <select value={customerCategory1} onChange={(e) => setCustomerCategory1(e.target.value)} className={styles.input}>
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={styles.label}>{L.custCat2}</label>
              <select value={customerCategory2} onChange={(e) => setCustomerCategory2(e.target.value)} className={styles.input}>
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.infoBox}>
              <span className={styles.infoBoxText}>
                {L.additionalRate}: +{calculations.totalAdditionalRate.toFixed(1)}%
              </span>
              <span className={styles.infoBoxSubText}>({L.clipped})</span>
            </div>

            <div>
              <label className={styles.label}>{L.interestType}</label>
              <div className={styles.buttonGroup}>
                <button onClick={() => setInterestType('Compound')} className={`${styles.button} ${interestType === 'Compound' ? styles.buttonActive : styles.buttonInactive}`}>
                  {L.compound}
                </button>
                <button onClick={() => setInterestType('Simple')} className={`${styles.button} ${interestType === 'Simple' ? styles.buttonActive : styles.buttonInactive}`}>
                  {L.simple}
                </button>
              </div>
            </div>

            {interestType === 'Compound' && (
              <div>
                <label className={styles.label}>{L.frequency}</label>
                <select value={frequency} onChange={(e) => setFrequency(e.target.value)} className={styles.input}>
                  <option value="Daily">{L.daily}</option>
                  <option value="Monthly">{L.monthly}</option>
                  <option value="Quarterly">{L.quarterly}</option>
                  <option value="Semi-Annual">{L.semiAnnual}</option>
                  <option value="Annual">{L.annual}</option>
                </select>
              </div>
            )}

            <div>
              <label className={styles.label}>{L.tenure} *</label>
              <div className={styles.tenureGroup}>
                <input type="number" value={tenure} onChange={(e) => setTenure(Number(e.target.value))} className={styles.inputTenure} />
                <select value={tenureUnit} onChange={(e) => setTenureUnit(e.target.value)} className={styles.selectTenure}>
                  <option value="Years">{L.years}</option>
                  <option value="Months">{L.months}</option>
                  <option value="Days">{L.days}</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.resultsContainer}>
          <div className={styles.card}>
            <h2 className={styles.sectionHeader}>{L.summary}</h2>
            <div className={styles.summaryGrid}>
              <div className={styles.summaryCard}>
                <div className={`${styles.summaryIcon} ${styles.iconGreen}`}>
                  <Landmark size={20} />
                </div>
                <div className={styles.summaryContent}>
                  <p className={styles.summaryLabel}>{L.maturityValue}</p>
                  <p className={styles.summaryValue}>{formatCurrency(calculations.maturity)}</p>
                </div>
              </div>

              <div className={styles.summaryCard}>
                <div className={`${styles.summaryIcon} ${styles.iconOrange}`}>
                  <TrendingUp size={20} />
                </div>
                <div className={styles.summaryContent}>
                  <p className={styles.summaryLabel}>{L.interestEarned}</p>
                  <p className={styles.summaryValue}>{formatCurrency(calculations.interest)}</p>
                </div>
              </div>

              <div className={styles.summaryCard}>
                <div className={`${styles.summaryIcon} ${styles.iconBlue}`}>
                  <Calendar size={20} />
                </div>
                <div className={styles.summaryContent}>
                  <p className={styles.summaryLabel}>{L.maturityDate}</p>
                  <p className={styles.summaryValue}>{calculations.formattedMaturityDate}</p>
                </div>
              </div>

              <div className={styles.summaryCard}>
                <div className={`${styles.summaryIcon} ${styles.iconPurple}`}>
                  <Percent size={20} />
                </div>
                <div className={styles.summaryContent}>
                  <p className={styles.summaryLabel}>{L.apy}</p>
                  <p className={`${styles.summaryValue} ${styles.apyValue}`}>{calculations.apy.toFixed(2)}%</p>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.card}>
            <h3 className={styles.sectionHeader}>{L.distribution}</h3>
            <div className={styles.chartGrid}>
              <div className={styles.donutContainer}>
                <Doughnut data={donutData} options={donutOptions} />
              </div>
              <div className={styles.legendContainer}>
                <div className={styles.legendItem}>
                  <span className={styles.legendColorBox} style={{ backgroundColor: '#7C3AED' }}></span>
                  <span>{L.principalLabel}</span>
                  <span className={styles.legendValue}>{formatCurrency(principal)}</span>
                </div>
                <div className={styles.legendItem}>
                  <span className={styles.legendColorBox} style={{ backgroundColor: '#4FC3DC' }}></span>
                  <span>{L.interestLabel}</span>
                  <span className={styles.legendValue}>{formatCurrency(calculations.interest)}</span>
                </div>
                <hr className={styles.legendDivider} />
                <div className={`${styles.legendItem} ${styles.legendTotal}`}>
                  <span>{L.total}</span>
                  <span>{formatCurrency(calculations.maturity)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.card}>
            <h3 className={styles.sectionHeader}>{L.projection}</h3>
            <div className={styles.barContainer}>
              <div style={{ height: 300 }}>
                <Bar data={barData} options={barOptions} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
