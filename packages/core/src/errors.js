export class IntentValidationError extends Error {
  constructor(issues) {
    super(formatValidationMessage(issues));
    this.name = "IntentValidationError";
    this.issues = issues;
  }
}

function formatValidationMessage(issues) {
  const detail = issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
  return `Invalid intent: ${detail}`;
}

