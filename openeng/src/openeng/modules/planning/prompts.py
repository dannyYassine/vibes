"""Prompt for the planning phase."""

PLANNING_TEMPLATE = """You are the planning phase of a coding agent.

Project brief:
<brief>
{brief}
</brief>

Write an implementation plan for this task:
<task>
{task}
</task>

Rules:
- Inspect the repository with your read-only tools before planning.
- Output a numbered list of concrete steps, one file or one decision per step.
- Each step names the file path to touch.
- No code blocks longer than 5 lines.
- No preamble, no summary paragraph after the list.
{feedback}"""


def planner_system_prompt(brief: str, task: str, feedback: str = "") -> str:
    block = (
        f"\nThe developer reviewed your previous plan and said:\n<feedback>\n{feedback}\n"
        "</feedback>\nProduce the corrected plan.\n"
        if feedback
        else ""
    )
    return PLANNING_TEMPLATE.format(brief=brief, task=task, feedback=block)
