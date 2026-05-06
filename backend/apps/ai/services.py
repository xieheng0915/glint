"""Content generation provider boundary."""


def generate_content(*, prompt, mode, source_content='', tone=None, language='en'):
    """Return deterministic placeholder content until an external provider is configured."""
    source = (source_content or '').strip()
    tone_label = tone or 'neutral'

    if language == 'zh':
        generated_text = _generate_zh(prompt, mode, source, tone_label)
        suggestions = [
            '检查结构是否符合你的写作目标。',
            '加入一个具体例子来增强可信度。',
            '发布前再调整标题和摘要。',
        ]
    else:
        generated_text = _generate_en(prompt, mode, source, tone_label)
        suggestions = [
            'Review the structure against your writing goal.',
            'Add one concrete example to make the piece more specific.',
            'Tune the title and excerpt before publishing.',
        ]

    return generated_text, suggestions


def _generate_en(prompt, mode, source, tone):
    if mode == 'title':
        return f'{prompt.strip().rstrip(".")}: a focused Glint post'
    if mode == 'excerpt':
        return f'A {tone} snapshot of {prompt.strip()} for readers who want the core idea fast.'
    if mode == 'summary':
        basis = source or prompt
        return f'Summary: {basis[:600].strip()}'
    if mode == 'outline':
        return (
            f'# Outline\n\n'
            f'1. Hook the reader with the core question: {prompt.strip()}\n'
            f'2. Establish the context and why it matters.\n'
            f'3. Develop the main insight with evidence or examples.\n'
            f'4. Close with a practical takeaway.'
        )
    if mode == 'rewrite':
        basis = source or prompt
        return f'Rewritten in a {tone} tone:\n\n{basis.strip()}'
    return (
        f'# Draft\n\n'
        f'{prompt.strip()}\n\n'
        f'Use this {tone} first pass as scaffolding. Expand each paragraph with lived detail, '
        f'evidence, and a clear reader takeaway.'
    )


def _generate_zh(prompt, mode, source, tone):
    if mode == 'title':
        return f'{prompt.strip().rstrip("。")}：一篇清晰的 Glint 文章'
    if mode == 'excerpt':
        return f'用{tone}语气快速概括「{prompt.strip()}」的核心价值。'
    if mode == 'summary':
        basis = source or prompt
        return f'摘要：{basis[:600].strip()}'
    if mode == 'outline':
        return (
            f'# 大纲\n\n'
            f'1. 用核心问题吸引读者：{prompt.strip()}\n'
            f'2. 交代背景和重要性。\n'
            f'3. 用例子或证据展开主要观点。\n'
            f'4. 用可执行的收获收尾。'
        )
    if mode == 'rewrite':
        basis = source or prompt
        return f'以{tone}语气改写：\n\n{basis.strip()}'
    return (
        f'# 初稿\n\n'
        f'{prompt.strip()}\n\n'
        f'这是一版{tone}语气的写作支架。继续补充细节、证据和明确的读者收获。'
    )
