import "./overview.css";

export default function OverviewLoading() {
  return <div className="overview" role="status" aria-label="در حال دریافت نمای کلی"><div className="ov-skeleton" style={{ minHeight: 48 }}/><div className="ov-skeleton"/><div className="ov-kpis">{[0, 1, 2, 3].map(index => <div key={index} className="ov-skeleton"/>)}</div><div className="ov-split"><div className="ov-skeleton" style={{ minHeight: 300 }}/><div className="ov-skeleton"/></div></div>;
}
