import React, { useEffect, useState } from 'react';
import { analyticsAPI } from '../services/api';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import './Analytics.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Title, Tooltip, Legend, Filler);
const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
const CATEGORY_COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#84cc16','#f97316','#64748b'];
const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState(6);

  useEffect(() => {
    const load = async () => { setLoading(true); try { const { data: d } = await analyticsAPI.spending({ months }); setData(d); } catch {} finally { setLoading(false); } };
    load();
  }, [months]);

  if (loading) return <div className="analytics-page">{[...Array(4)].map((_,i) => <div key={i} className="shimmer" style={{height:300,borderRadius:16,marginBottom:16}} />)}</div>;

  const categoryChart = { labels: data?.categoryBreakdown?.map(c => c._id || 'other') || [], datasets: [{ data: data?.categoryBreakdown?.map(c => c.total) || [], backgroundColor: CATEGORY_COLORS, borderWidth: 0 }] };
  const monthlySpend = data?.monthlySpending || [];
  const monthlyIncome = data?.monthlyIncome || [];
  const monthlyChart = { labels: monthlySpend.map(m => MONTH_NAMES[m._id.month - 1]), datasets: [{ label: 'Income', data: monthlyIncome.map(m => m.totalReceived), borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, tension: 0.4, borderWidth: 2 },{ label: 'Spending', data: monthlySpend.map(m => m.totalSpent), borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)', fill: true, tension: 0.4, borderWidth: 2 }] };
  const barChart = { labels: data?.categoryBreakdown?.map(c => c._id || 'other') || [], datasets: [{ label: 'Amount Spent', data: data?.categoryBreakdown?.map(c => c.total) || [], backgroundColor: CATEGORY_COLORS.map(c => c + '99'), borderColor: CATEGORY_COLORS, borderWidth: 1, borderRadius: 6 }] };
  const chartOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } }, scales: { x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(30,58,95,0.5)' } }, y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(30,58,95,0.5)' } } } };

  return (
    <div className="analytics-page">
      <div className="page-header">
        <div><h2>Analytics</h2><p className="text-muted">Spending insights</p></div>
        <select className="input" style={{width:'auto'}} value={months} onChange={e => setMonths(e.target.value)}>{[3,6,12].map(m => <option key={m} value={m}>Last {m} months</option>)}</select>
      </div>
      <div className="grid-3">
        <div className="card summary-card"><p className="summary-label">Total Spent</p><p className="summary-val" style={{color:'#ef4444'}}>{fmt(data?.totalSpent || 0)}</p></div>
        <div className="card summary-card"><p className="summary-label">Avg Monthly</p><p className="summary-val">{fmt(data?.avgMonthly || 0)}</p></div>
        <div className="card summary-card"><p className="summary-label">Top Category</p><p className="summary-val" style={{textTransform:'capitalize',fontSize:20}}>{data?.categoryBreakdown?.[0]?._id || 'N/A'}</p></div>
      </div>
      {data?.insights?.length > 0 && (<div className="card insights-card"><h4>🤖 AI Insights</h4><ul className="insights-list">{data.insights.map((insight, i) => <li key={i} className="insight-item">{insight}</li>)}</ul></div>)}
      <div className="charts-grid">
        <div className="card chart-card"><h4>Income vs Spending</h4>{monthlySpend.length > 0 ? <div style={{height:280}}><Line data={monthlyChart} options={chartOpts} /></div> : <p className="empty-state">Not enough data</p>}</div>
        <div className="card chart-card"><h4>By Category</h4>{categoryChart.labels.length > 0 ? <div style={{height:280}}><Doughnut data={categoryChart} options={{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right',labels:{color:'#94a3b8'}}}}} /></div> : <p className="empty-state">No data</p>}</div>
      </div>
      <div className="card"><h4>Category Bar Chart</h4>{barChart.labels.length > 0 ? <div style={{height:260}}><Bar data={barChart} options={chartOpts} /></div> : <p className="empty-state">No data</p>}</div>
    </div>
  );
}
