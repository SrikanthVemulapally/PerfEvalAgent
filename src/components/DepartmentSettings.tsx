import { useState, useEffect } from 'react';

interface Department {
  id: number;
  name: string;
  description?: string;
  color: string;
  teams: string[];
}

export default function DepartmentSettings() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [unassignedTeams, setUnassignedTeams] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptColor, setNewDeptColor] = useState('#3B82F6');
  const [draggedTeam, setDraggedTeam] = useState<{ team: string; fromDeptId?: number } | null>(null);

  const colors = [
    '#3B82F6', // blue
    '#10B981', // green
    '#F59E0B', // amber
    '#EF4444', // red
    '#8B5CF6', // purple
    '#EC4899', // pink
    '#06B6D4', // cyan
    '#F97316', // orange
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [deptsRes, teamsRes] = await Promise.all([
        fetch('/api/departments'),
        fetch('/api/departments/unassigned-teams')
      ]);
      
      const deptsData = await deptsRes.json();
      const teamsData = await teamsRes.json();
      
      setDepartments(deptsData);
      setUnassignedTeams(teamsData);
    } catch (error) {
      console.error('Failed to load departments:', error);
    } finally {
      setLoading(false);
    }
  };

  const createDepartment = async () => {
    if (!newDeptName.trim()) return;
    
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDeptName, color: newDeptColor })
      });
      
      if (res.ok) {
        setNewDeptName('');
        setNewDeptColor('#3B82F6');
        loadData();
      }
    } catch (error) {
      console.error('Failed to create department:', error);
    }
  };

  const deleteDepartment = async (id: number) => {
    if (!confirm('Delete this department? Teams will become unassigned.')) return;
    
    try {
      await fetch(`/api/departments/${id}`, { method: 'DELETE' });
      loadData();
    } catch (error) {
      console.error('Failed to delete department:', error);
    }
  };

  const updateDepartmentTeams = async (deptId: number, teams: string[]) => {
    try {
      await fetch(`/api/departments/${deptId}/teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teams })
      });
      loadData();
    } catch (error) {
      console.error('Failed to update teams:', error);
    }
  };

  const handleDragStart = (team: string, fromDeptId?: number) => {
    setDraggedTeam({ team, fromDeptId });
  };

  const handleDrop = (toDeptId?: number) => {
    if (!draggedTeam) return;
    
    const { team, fromDeptId } = draggedTeam;
    
    // Remove from source
    if (fromDeptId !== undefined) {
      const dept = departments.find(d => d.id === fromDeptId);
      if (dept) {
        const newTeams = dept.teams.filter(t => t !== team);
        updateDepartmentTeams(fromDeptId, newTeams);
      }
    }
    
    // Add to destination
    if (toDeptId !== undefined) {
      const dept = departments.find(d => d.id === toDeptId);
      if (dept && !dept.teams.includes(team)) {
        updateDepartmentTeams(toDeptId, [...dept.teams, team]);
      }
    }
    
    setDraggedTeam(null);
  };

  if (loading) {
    return <div className="p-8 text-center">Loading departments...</div>;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Department Management</h2>
        <p className="text-sm text-gray-600">Organize teams into departments. Drag and drop teams to assign them.</p>
      </div>

      {/* Create New Department */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Create New Department</h3>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Department name"
            value={newDeptName}
            onChange={(e) => setNewDeptName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && createDepartment()}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex items-center gap-2">
            {colors.map(color => (
              <button
                key={color}
                onClick={() => setNewDeptColor(color)}
                className={`w-6 h-6 rounded-full border-2 ${newDeptColor === color ? 'border-gray-900' : 'border-gray-300'}`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
          <button
            onClick={createDepartment}
            disabled={!newDeptName.trim()}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            Create
          </button>
        </div>
      </div>

      {/* Departments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {departments.map(dept => (
          <div
            key={dept.id}
            className="bg-white rounded-lg border-2 border-gray-200 overflow-hidden"
            style={{ borderTopColor: dept.color, borderTopWidth: '4px' }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(dept.id)}
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-gray-900">{dept.name}</h3>
                <button
                  onClick={() => deleteDepartment(dept.id)}
                  className="text-red-600 hover:text-red-800 text-xs"
                  title="Delete department"
                >
                  ✕
                </button>
              </div>
              
              <div className="text-xs text-gray-500 mb-2">{dept.teams.length} teams</div>
              
              <div className="space-y-1 min-h-[100px] max-h-[300px] overflow-y-auto">
                {dept.teams.length === 0 ? (
                  <div className="text-xs text-gray-400 italic py-4 text-center border-2 border-dashed border-gray-200 rounded">
                    Drag teams here
                  </div>
                ) : (
                  dept.teams.map(team => (
                    <div
                      key={team}
                      draggable
                      onDragStart={() => handleDragStart(team, dept.id)}
                      className="px-3 py-2 bg-gray-50 rounded text-sm text-gray-700 cursor-move hover:bg-gray-100 border border-gray-200"
                    >
                      {team}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Unassigned Teams */}
      <div className="bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">
          Unassigned Teams ({unassignedTeams.length})
        </h3>
        <div
          className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2"
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => handleDrop(undefined)}
        >
          {unassignedTeams.length === 0 ? (
            <div className="col-span-full text-xs text-gray-400 italic py-4 text-center">
              All teams are assigned to departments
            </div>
          ) : (
            unassignedTeams.map(team => (
              <div
                key={team}
                draggable
                onDragStart={() => handleDragStart(team)}
                className="px-3 py-2 bg-white rounded text-sm text-gray-700 cursor-move hover:bg-gray-100 border border-gray-300"
              >
                {team}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
