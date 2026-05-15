class AIError(Exception):
    pass


class AIUnavailableError(AIError):
    pass


class UnauthorizedAIError(AIError):
    pass


class EmptyAIContextError(AIError):
    pass
