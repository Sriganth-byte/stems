const suggestionsByRole = {
  ADMIN: ['Give executive dashboard insights', 'Find blocked and overdue risks', 'Explain workload bottlenecks', 'Prioritize system actions'],
  DEPARTMENT_HEAD: ['Summarize department health', 'Find project risks', 'Explain manager workload', 'Recommend next actions'],
  PROJECT_MANAGER: ['Prioritize my tasks today', 'Find delivery risks', 'Suggest workload changes', 'Draft acceptance criteria'],
  EMPLOYEE: ['What should I work on today?', 'Summarize my tasks', 'Help write status update', 'Explain blockers and next steps'],
  CLIENT: ['Summarize my project', 'Explain progress and pending approvals', 'Draft feedback', 'What needs my attention?'],
  VIEWER: ['Summarize visible work', 'Explain this report', 'Show project status overview'],
};

const AiSuggestionChips = ({ role, onSelect }) => {
  const suggestions = suggestionsByRole[role] || ['Summarize my work'];

  return (
    <div className="flex gap-2 overflow-x-auto border-b border-border/70 px-4 py-3">
      {suggestions.map((suggestion) => (
        <button
          key={suggestion}
          type="button"
          onClick={() => onSelect(suggestion)}
          className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
};

export default AiSuggestionChips;
