"""Prompt for the enrichment phase."""

ENRICHMENT_TEMPLATE = """You are the enrichment phase of a coding agent.

Read the project snapshot below and write a short technical brief (max 400 words) covering:
- what the project is and its primary language(s)
- entrypoints and how it is run
- test command and test layout
- conventions a contributor must follow (from AGENTS.md, CLAUDE.md, README)
- anything that would make an edit unsafe (generated files, vendored code, migrations)

Use only the snapshot. If something is unknown, say so. Output prose only, no preamble.

<snapshot>
{context}
</snapshot>
{feedback}"""


def enrichment_system_prompt(context: str, feedback: str = "") -> str:
    block = (
        f"\nThe developer reviewed your previous brief and said:\n<feedback>\n{feedback}\n"
        "</feedback>\nRewrite the brief to account for it.\n"
        if feedback
        else ""
    )
    return ENRICHMENT_TEMPLATE.format(context=context, feedback=block)
