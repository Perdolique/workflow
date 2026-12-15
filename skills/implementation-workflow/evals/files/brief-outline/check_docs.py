from pathlib import Path
lines = Path("README.md").read_text().splitlines()
assert lines[0].startswith("# ")
assert all(line == line.rstrip() for line in lines)
assert lines[2] == "Your guest list is available offline."
print("Markdown check passed")
