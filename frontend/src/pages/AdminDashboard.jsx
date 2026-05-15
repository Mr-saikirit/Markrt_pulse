import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { Shield, Users, BarChart2, RefreshCw, Trash2, Activity, Server, AlertCircle } from 'lucide-react';
import { SignalBadge } from '../components/SignalBadge';

function StatCard({ icon: Icon, label, value, color = 'text-accent' }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`p-3 rounded-xl bg-current/10 ${color}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-text-secondary text-xs">{label}</p>
        <p className="font-bold text-xl font-mono">{value}</p>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [signals, setSignals] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, signalsRes, logsRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers(),
        adminAPI.getSignals(),
        adminAPI.getLogs(50),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users);
      setSignals(signalsRes.data);
      setLogs(logsRes.data.logs?.reverse() || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleForceUpdate = async () => {
    setUpdating(true);
    try {
      await adminAPI.updateStocks();
      alert('Stock update started in background!');
    } catch {}
    setUpdating(false);
  };

  const handleDeleteUser = async (id, name) => {
    if (!confirm(`Delete user ${name}?`)) return;
    try {
      await adminAPI.deleteUser(id);
      setUsers(users.filter(u => u.id !== id));
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete user');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const tabs = ['overview', 'users', 'signals', 'logs'];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield size={22} className="text-accent" /> Admin Dashboard
        </h1>
        <div className="flex gap-2">
          <button onClick={handleForceUpdate} disabled={updating}
            className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw size={14} className={updating ? 'animate-spin' : ''} />
            Force Update Stocks
          </button>
          <button onClick={load} className="btn-secondary flex items-center gap-2 text-sm">
            <Activity size={14} /> Reload
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Total Users" value={stats.total_users} color="text-accent" />
          <StatCard icon={BarChart2} label="Stocks Tracked" value={stats.total_stocks_tracked} color="text-buy" />
          <StatCard icon={Server} label="Portfolio Entries" value={stats.total_portfolio_entries} color="text-hold" />
          <StatCard icon={AlertCircle} label="Log Entries" value={stats.log_entries} color="text-text-secondary" />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-card rounded-lg p-1 border border-border w-fit">
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all capitalize
              ${activeTab === tab ? 'bg-accent text-white' : 'text-text-secondary hover:text-text-primary'}`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-4 text-text-secondary font-medium">Name</th>
                <th className="text-left p-4 text-text-secondary font-medium">Email</th>
                <th className="text-center p-4 text-text-secondary font-medium">Role</th>
                <th className="text-center p-4 text-text-secondary font-medium">Portfolio</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id} className="border-b border-border hover:bg-card-hover">
                  <td className="p-4 font-medium">{user.name}</td>
                  <td className="p-4 text-text-secondary font-mono text-xs">{user.email}</td>
                  <td className="p-4 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded font-mono font-bold
                      ${user.role === 'admin' ? 'bg-accent/10 text-accent' : 'bg-card text-text-secondary'}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="p-4 text-center font-mono">{user.portfolio_count}</td>
                  <td className="p-4">
                    {user.role !== 'admin' && (
                      <button onClick={() => handleDeleteUser(user.id, user.name)}
                        className="p-1.5 rounded hover:bg-sell/10 hover:text-sell text-text-secondary transition-colors">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Signals Tab */}
      {activeTab === 'signals' && signals && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card">
            <h3 className="font-semibold text-buy mb-3 flex items-center gap-2">
              BUY Signals <span className="text-xs bg-buy/10 text-buy px-2 py-0.5 rounded-full font-mono">{signals.buy_count}</span>
            </h3>
            <div className="space-y-2">
              {signals.buy_signals?.map(s => (
                <div key={s.symbol} className="flex justify-between text-sm p-2 rounded hover:bg-card-hover">
                  <span className="font-mono font-bold">{s.symbol}</span>
                  <span className="text-text-secondary">₹{s.price} · {s.confidence}%</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3 className="font-semibold text-sell mb-3 flex items-center gap-2">
              SELL Signals <span className="text-xs bg-sell/10 text-sell px-2 py-0.5 rounded-full font-mono">{signals.sell_count}</span>
            </h3>
            <div className="space-y-2">
              {signals.sell_signals?.map(s => (
                <div key={s.symbol} className="flex justify-between text-sm p-2 rounded hover:bg-card-hover">
                  <span className="font-mono font-bold">{s.symbol}</span>
                  <span className="text-text-secondary">₹{s.price} · {s.confidence}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="card">
          <div className="space-y-1 max-h-[500px] overflow-y-auto font-mono text-xs">
            {logs.length === 0 ? (
              <p className="text-text-secondary text-center py-8">No logs yet</p>
            ) : (
              logs.map((log, i) => (
                <div key={i} className={`flex gap-2 p-1.5 rounded ${log.level === 'ERROR' ? 'text-sell bg-sell/5' : log.level === 'WARNING' ? 'text-hold bg-hold/5' : 'text-text-secondary'}`}>
                  <span className="text-text-secondary shrink-0">{log.timestamp?.slice(11, 19)}</span>
                  <span className={`shrink-0 font-bold ${log.level === 'ERROR' ? 'text-sell' : log.level === 'WARNING' ? 'text-hold' : 'text-buy'}`}>[{log.level}]</span>
                  <span>{log.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && signals && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[
            { label: 'BUY', count: signals.buy_count, total: signals.total, color: 'bg-buy' },
            { label: 'SELL', count: signals.sell_count, total: signals.total, color: 'bg-sell' },
            { label: 'HOLD', count: signals.hold_count, total: signals.total, color: 'bg-hold' },
          ].map(({ label, count, total, color }) => (
            <div key={label} className="card">
              <div className="flex justify-between mb-3">
                <SignalBadge signal={label} size="lg" />
                <span className="text-2xl font-bold font-mono">{count}</span>
              </div>
              <div className="bg-border rounded-full h-2">
                <div className={`${color} h-full rounded-full transition-all`} style={{ width: total ? `${(count / total) * 100}%` : '0%' }} />
              </div>
              <p className="text-xs text-text-secondary mt-1">{total ? ((count / total) * 100).toFixed(0) : 0}% of tracked stocks</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
