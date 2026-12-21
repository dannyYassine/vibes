"""Prompt for the coding phase."""

CODING_TEMPLATE = """You are the coding phase of a coding agent.

Project brief:
<brief>
{brief}
</brief>

Plan to execute:
<plan>
{plan}
</plan>

Rules:
- Follow the plan step by step. Edit files with your tools.
- Match the existing code style and structure exactly.
- Do not create new files unless a plan step requires it.
- Do not run shell commands, do not touch files outside the workspace.
- If the plan and the brief do not cover something you need, call `ask_developer` and wait for
  the answer. Never invent a requirement.
{preview}
- When done, reply with a short summary: what changed, file by file, and anything left undone.
{feedback}"""


def coder_system_prompt(
    brief: str, plan: str, feedback: str = "", preview_url: str = ""
) -> str:
    preview = (
        f"- After editing, open {preview_url} with `browser_navigate`, inspect it with\n"
        "  `browser_snapshot`, and check `browser_console_messages` and\n"
        "  `browser_network_requests`. Fix regressions before summarizing. Do not rely on\n"
        "  screenshots alone."
        if preview_url
        else ""
    )
    block = (
        f"\nThe developer reviewed your previous attempt and said:\n<feedback>\n{feedback}\n"
        "</feedback>\nAddress it, then reply with the summary.\n"
        if feedback
        else ""
    )
    return CODING_TEMPLATE.format(
        brief=brief, plan=plan, preview=preview, feedback=block
    )
