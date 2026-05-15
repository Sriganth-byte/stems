import json
import re


def parse_json_response(text, fallback_key="text"):
    if isinstance(text, dict):
        return text
    if not text:
        return {fallback_key: "I could not generate a reliable response for this request."}
    try:
        return json.loads(text)
    except (TypeError, ValueError):
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end > start:
            try:
                return json.loads(text[start:end + 1])
            except ValueError:
                pass
    return {fallback_key: text}


def _as_list(value):
    if value is None:
        return []
    if isinstance(value, list):
        return value
    return [value]


def _clean_text(value):
    if value is None:
        return ""
    return str(value).strip()


def _humanize_key(key):
    return str(key).replace("_", " ").strip().title()


def _metric_items(metrics):
    if isinstance(metrics, dict):
        return [
            {"label": _humanize_key(key), "value": value, "status": "neutral"}
            for key, value in metrics.items()
        ]
    items = []
    for metric in _as_list(metrics):
        if isinstance(metric, dict):
            label = metric.get("label") or metric.get("name") or metric.get("key")
            value = metric.get("value")
            if label:
                items.append({
                    "label": _clean_text(label),
                    "value": value if value is not None else "",
                    "status": metric.get("status", "neutral"),
                })
        elif metric:
            items.append({"label": _clean_text(metric), "value": "", "status": "neutral"})
    return items


def _section_items(sections):
    normalized = []
    if isinstance(sections, dict):
        sections = [{"heading": key, "items": value} for key, value in sections.items()]
    for section in _as_list(sections):
        if isinstance(section, dict):
            heading = _clean_text(section.get("heading") or section.get("title") or "Details")
            items = section.get("items") or section.get("bullets") or section.get("content") or []
            normalized.append({
                "heading": heading,
                "items": [_clean_text(item) for item in _as_list(items) if _clean_text(item)],
            })
        elif section:
            normalized.append({"heading": "Details", "items": [_clean_text(section)]})
    return [section for section in normalized if section["items"]]


def _action_items(actions):
    normalized = []
    for action in _as_list(actions):
        if isinstance(action, dict):
            label = _clean_text(action.get("label") or action.get("action") or action.get("title"))
            if label:
                normalized.append({
                    "label": label,
                    "priority": _clean_text(action.get("priority") or "medium").lower(),
                    "reason": _clean_text(action.get("reason") or action.get("why")),
                })
        elif action:
            normalized.append({"label": _clean_text(action), "priority": "medium", "reason": ""})
    return normalized


def _plain_text_to_sections(text):
    text = _clean_text(text)
    if not text:
        return []
    sections = []
    current = None
    for raw_line in text.splitlines():
        line = raw_line.strip(" \t-*")
        if not line:
            continue
        heading_match = re.match(r"^#{1,3}\s+(.+)$", line)
        colon_heading = line.endswith(":") and len(line) <= 80
        if heading_match or colon_heading:
            heading = heading_match.group(1) if heading_match else line[:-1]
            current = {"heading": heading, "items": []}
            sections.append(current)
            continue
        line = re.sub(r"^\d+[\.)]\s*", "", line)
        if current is None:
            current = {"heading": "Key Points", "items": []}
            sections.append(current)
        current["items"].append(line)
    return [section for section in sections if section["items"]]


def ensure_human_response_schema(value, default_title="AI Insight", metrics=None):
    data = parse_json_response(value, fallback_key="answer")
    if not isinstance(data, dict):
        data = {"answer": _clean_text(value)}

    raw_answer = data.get("answer") or data.get("text") or data.get("summary") or ""
    sections = _section_items(data.get("sections"))
    if not sections and raw_answer:
        sections = _plain_text_to_sections(raw_answer)

    summary = _clean_text(data.get("summary"))
    if not summary and raw_answer:
        first_line = next((line.strip() for line in str(raw_answer).splitlines() if line.strip()), "")
        summary = re.sub(r"^#{1,3}\s*", "", first_line)

    result = {
        "title": _clean_text(data.get("title")) or default_title,
        "summary": summary or "I reviewed the authorized context and prepared the key points below.",
        "metrics": _metric_items(data.get("metrics") if data.get("metrics") is not None else metrics),
        "sections": sections,
        "actions": _action_items(data.get("actions") or data.get("suggested_actions")),
        "footer": _clean_text(data.get("footer")),
    }
    result["answer_markdown"] = format_human_response_markdown(result)
    result["answer"] = result["answer_markdown"]
    return result


def format_human_response_markdown(data):
    lines = []
    title = _clean_text(data.get("title"))
    if title:
        lines.append(f"### {title}")
    summary = _clean_text(data.get("summary"))
    if summary:
        lines.extend(["", summary])

    metrics = _metric_items(data.get("metrics"))
    if metrics:
        lines.extend(["", "**Key Numbers**"])
        for metric in metrics[:6]:
            value = _clean_text(metric.get("value"))
            label = _clean_text(metric.get("label"))
            lines.append(f"- {label}: {value}" if value else f"- {label}")

    for section in _section_items(data.get("sections")):
        lines.extend(["", f"**{section['heading']}**"])
        for item in section["items"]:
            lines.append(f"- {item}")

    actions = _action_items(data.get("actions"))
    if actions:
        lines.extend(["", "**Recommended Actions**"])
        for action in actions:
            reason = f" - {action['reason']}" if action.get("reason") else ""
            priority = action.get("priority", "medium").title()
            lines.append(f"- [{priority}] {action['label']}{reason}")

    footer = _clean_text(data.get("footer"))
    if footer:
        lines.extend(["", footer])
    return "\n".join(lines).strip()


def ensure_risk_schema(value):
    data = parse_json_response(value, fallback_key="summary")
    result = {
        "risk_level": data.get("risk_level", "MEDIUM"),
        "summary": data.get("summary") or data.get("text") or "Risk analysis completed with limited detail.",
        "reasons": data.get("reasons", []),
        "suggested_actions": data.get("suggested_actions", []),
    }
    result["answer"] = format_human_response_markdown({
        "title": f"{result['risk_level']} Risk",
        "summary": result["summary"],
        "sections": [{"heading": "Reasons", "items": result["reasons"]}],
        "actions": result["suggested_actions"],
    })
    return result


def ensure_workload_schema(value):
    data = parse_json_response(value, fallback_key="summary")
    result = {
        "summary": data.get("summary") or data.get("text") or "Workload analysis completed with limited detail.",
        "overloaded_users": data.get("overloaded_users", []),
        "underloaded_users": data.get("underloaded_users", []),
        "suggestions": data.get("suggestions", []),
    }
    result["answer"] = format_human_response_markdown({
        "title": "Workload Suggestions",
        "summary": result["summary"],
        "sections": [
            {"heading": "Overloaded Users", "items": result["overloaded_users"]},
            {"heading": "Available Capacity", "items": result["underloaded_users"]},
        ],
        "actions": result["suggestions"],
    })
    return result


def ensure_task_description_schema(value):
    data = parse_json_response(value, fallback_key="description")
    result = {
        "description": data.get("description") or data.get("text") or "",
        "objective": data.get("objective", ""),
        "expected_output": data.get("expected_output", ""),
        "acceptance_criteria": data.get("acceptance_criteria", []),
    }
    result["answer"] = format_human_response_markdown({
        "title": "Task Draft",
        "summary": result["description"],
        "sections": [
            {"heading": "Objective", "items": [result["objective"]]},
            {"heading": "Expected Output", "items": [result["expected_output"]]},
            {"heading": "Acceptance Criteria", "items": result["acceptance_criteria"]},
        ],
    })
    return result


def ensure_status_update_schema(value):
    data = parse_json_response(value, fallback_key="status_update")
    result = {
        "status_update": data.get("status_update") or data.get("text") or "",
        "tone": data.get("tone", "professional"),
        "suggested_next_step": data.get("suggested_next_step", ""),
    }
    result["answer"] = format_human_response_markdown({
        "title": "Status Update",
        "summary": result["status_update"],
        "actions": [{"label": result["suggested_next_step"], "priority": "medium"}] if result["suggested_next_step"] else [],
    })
    return result
