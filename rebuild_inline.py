import re, sys

css = open('sethit-step1.css', encoding='utf-8').read()
js = open('sethit-step1.js', encoding='utf-8').read()

def rebuild(path):
    data = open(path, encoding='utf-8', errors='strict').read()
    start = data.index('<style id="sh-inline-css">')
    end = data.index('</style>', start) + len('</style>')
    block = data[start:end]
    # the inline block is <style ...>...</style> followed by <script>js</script>
    after = data[end:]
    assert after.lstrip().startswith('<script>'), 'script not found after style block'
    sstart = end + after.index('<script>')
    send = data.index('</script>', sstart)
    new_style = '<style id="sh-inline-css">\n' + css + '</style>'
    new_js = '<script>\n' + js + '</script>'
    out = data[:start] + new_style + '\n  ' + new_js + data[send + len('</script>'):]
    open(path, 'w', encoding='utf-8').write(out)
    print(path, 'rebuilt')

for p in sys.argv[1:]:
    rebuild(p)
