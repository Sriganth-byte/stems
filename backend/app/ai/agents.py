class BaseAgent:
    name = 'BaseAgent'

    def run(self, payload):
        return {
            'agent': self.name,
            'result': payload,
            'requires_confirmation': False,
        }


class TaskAssignmentAgent(BaseAgent):
    name = 'TaskAssignmentAgent'


class DelayRiskAgent(BaseAgent):
    name = 'DelayRiskAgent'


class ProductivityInsightsAgent(BaseAgent):
    name = 'ProductivityInsightsAgent'


class DailySummaryAgent(BaseAgent):
    name = 'DailySummaryAgent'


class ChatAssistantAgent(BaseAgent):
    name = 'ChatAssistantAgent'


class WorkloadBalancingAgent(BaseAgent):
    name = 'WorkloadBalancingAgent'


class ReportGenerationAgent(BaseAgent):
    name = 'ReportGenerationAgent'


class ProjectRiskAgent(BaseAgent):
    name = 'ProjectRiskAgent'
