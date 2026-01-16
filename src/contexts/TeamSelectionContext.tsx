import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface TeamSelectionContextType {
  selectedTeams: string[];
  setSelectedTeams: (teams: string[]) => void;
  toggleTeam: (team: string) => void;
  clearTeams: () => void;
  selectAllTeams: (teams: string[]) => void;
  isLoading: boolean;
}

const TeamSelectionContext = createContext<TeamSelectionContextType | undefined>(undefined);

const PREFERENCE_KEY = 'selected_teams';

export function TeamSelectionProvider({ children }: { children: ReactNode }) {
  const [selectedTeams, setSelectedTeamsState] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load from backend on mount
  useEffect(() => {
    const loadFromBackend = async () => {
      try {
        const response = await fetch(`/api/user-preferences/${PREFERENCE_KEY}`);
        if (response.ok) {
          const data = await response.json();
          if (data.value && Array.isArray(data.value)) {
            setSelectedTeamsState(data.value);
          }
        }
      } catch (error) {
        console.error('Error loading selected teams from backend:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadFromBackend();
  }, []);

  // Save to backend whenever selection changes
  useEffect(() => {
    if (!isLoading && selectedTeams.length >= 0) {
      const saveToBackend = async () => {
        try {
          await fetch('/api/user-preferences', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              key: PREFERENCE_KEY,
              value: selectedTeams,
            }),
          });
        } catch (error) {
          console.error('Error saving selected teams to backend:', error);
        }
      };

      saveToBackend();
    }
  }, [selectedTeams, isLoading]);

  const setSelectedTeams = (teams: string[]) => {
    setSelectedTeamsState(teams);
  };

  const toggleTeam = (team: string) => {
    setSelectedTeamsState(prev => {
      if (prev.includes(team)) {
        return prev.filter(t => t !== team);
      } else {
        return [...prev, team];
      }
    });
  };

  const clearTeams = () => {
    setSelectedTeamsState([]);
  };

  const selectAllTeams = (teams: string[]) => {
    setSelectedTeamsState(teams);
  };

  return (
    <TeamSelectionContext.Provider
      value={{
        selectedTeams,
        setSelectedTeams,
        toggleTeam,
        clearTeams,
        selectAllTeams,
        isLoading,
      }}
    >
      {children}
    </TeamSelectionContext.Provider>
  );
}

export function useTeamSelection() {
  const context = useContext(TeamSelectionContext);
  if (context === undefined) {
    throw new Error('useTeamSelection must be used within a TeamSelectionProvider');
  }
  return context;
}
