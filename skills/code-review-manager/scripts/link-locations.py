#!/usr/bin/env python3
"""Turn the file locations in a code-review report into clickable links.

Usage:
    python3 link-locations.py REPORT --repo REPO_PATH                             # the user's own local work
    python3 link-locations.py REPORT --repo REPO_PATH --pr PR_URL --commit SHA    # someone else's PR or MR

Only `Where:` and `Post at:` lines outside fenced code blocks change. On them a
backticked `path`, `path:N`, `path:N-M`, or a short `:N` / `:N-M` (the file
named just before it on the line) becomes a link when the path is a file in the
repo. Local work opens the file in VS Code at the line. A PR opens the file at
the commit on its host: bitbucket.org, github.com or gitlab.com. For a Bitbucket
PR, the report's first link to the PR also gets an "open in VS Code" link after
it, for Atlassian's VS Code extension.

Running it again changes nothing. It prints how many locations it linked and
the ones with a line number it could not resolve. On an error the report is
left unchanged.
"""
import argparse
import os
import re
import subprocess
import sys
from urllib.parse import quote, urlsplit

LOCATION_LINES = ("Where:", "Post at:")
FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,})(.*)$")
# A Markdown link, which is left alone, or a backticked token outside one.
PIECE = re.compile(
    r"(?P<link>\[(?:[^\[\]`]|`[^`]*`)*\]\((?:[^()\s]|\([^()\s]*\))*\))"
    r"|`(?P<token>[^`]+)`"
)
LINKED_TOKEN = re.compile(r"^\[`([^`]+)`\]\(")
LOCATION = re.compile(r"^(?P<path>.*?)(?::(?P<first>\d+)(?:-(?P<last>\d+))?)?$")
OPEN_PR = "atlascode/openPullRequest"


def fail(why):
    sys.exit(f"error: {why}. The report was left unchanged.")


def repo_files(repo, commit):
    """The repo's files: at the commit, or tracked plus untracked when there is none."""
    if commit:
        command = ["ls-tree", "-r", "--name-only", "--full-tree", "-z", commit]
    else:
        command = ["ls-files", "--cached", "--others", "--exclude-standard", "-z"]
    try:
        result = subprocess.run(
            ["git", "-C", repo, *command],
            capture_output=True, encoding="utf-8", errors="replace",
        )
    except OSError as error:
        fail(f"could not run git: {error}")
    if result.returncode != 0:
        fail(f"git {command[0]} failed for {repo}: {result.stderr.strip()}")
    return set(filter(None, result.stdout.split("\0")))


def make_resolver(files):
    by_name = {}
    for file in files:
        by_name.setdefault(file.rsplit("/", 1)[-1], []).append(file)

    def resolve(path):
        """The repo file a path means: the exact file, or the only file with that name."""
        if path in files:
            return path
        if "/" not in path and len(by_name.get(path, ())) == 1:
            return by_name[path][0]
        return None

    return resolve


def bitbucket_target(repo_url, commit):
    def target(file, first, last):
        url = f"{repo_url}/src/{commit}/{quote(file)}"
        if file.endswith(".md"):
            url += "?fileviewer=file-view-default"
        if first:
            url += f"#lines-{first}" + (f":{last}" if last else "")
        return url

    return target


def github_target(repo_url, commit):
    def target(file, first, last):
        url = f"{repo_url}/blob/{commit}/{quote(file)}"
        if file.endswith(".md"):
            url += "?plain=1"
        if first:
            url += f"#L{first}" + (f"-L{last}" if last else "")
        return url

    return target


def gitlab_target(repo_url, commit):
    def target(file, first, last):
        url = f"{repo_url}/-/blob/{commit}/{quote(file)}"
        if file.endswith(".md"):
            url += "?plain=1"
        if first:
            url += f"#L{first}" + (f"-{last}" if last else "")
        return url

    return target


# Each PR host: what follows the repo in a PR address, and how it links a file at a commit.
PR_HOSTS = {
    "bitbucket.org": ("/pull-requests/", bitbucket_target),
    "github.com": ("/pull/", github_target),
    "gitlab.com": ("/-/merge_requests/", gitlab_target),
}


def vscode_target(repo):
    root = os.path.abspath(repo)

    def target(file, first, last):
        return "vscode://file" + quote(os.path.join(root, file)) + (f":{first}" if first else "")

    return target


def outside_fences(lines):
    """Yield the index of each line that is not part of a fenced code block."""
    fence = None
    for index, line in enumerate(lines):
        match = FENCE.match(line)
        if fence:
            if match and match[1][0] == fence[0] and len(match[1]) >= len(fence) and not match[2].strip():
                fence = None
        elif match and not (match[1][0] == "`" and "`" in match[2]):
            fence = match[1]
        else:
            yield index


def link_line(line, resolve, target):
    """Link the locations on one line. Returns the line, how many it linked, and the ones it could not."""
    current = None  # the file named just before, which a short `:N` means
    linked = 0
    unresolved = []

    def replace(match):
        nonlocal current, linked
        if match["link"]:
            already = LINKED_TOKEN.match(match["link"])
            path = LOCATION.match(already[1])["path"] if already else ""
            if path:
                current = resolve(path)
            return match[0]
        token = match["token"]
        path, first, last = LOCATION.match(token).group("path", "first", "last")
        if path:
            file = resolve(path)
            # A line number or a slash makes it a file even when it is not in the repo;
            # anything else unknown may be a function name, which names no file.
            if file or first or "/" in path:
                current = file
        else:
            file = current
        if not file:
            if first:
                unresolved.append(token)
            return match[0]
        linked += 1
        return f"[`{token}`]({target(file, first, last)})"

    return PIECE.sub(replace, line), linked, unresolved


def add_open_pr_link(lines, indexes, pr_url):
    """Put the "open in VS Code" link after the first link to the PR. Returns whether it found one."""
    pr_link = re.compile(r"\[[^\]]*\]\(" + re.escape(pr_url) + r"\)")
    for index in indexes:
        match = pr_link.search(lines[index])
        if match:
            insert = f" ([open in VS Code](vscode://atlassian.{OPEN_PR}?q={quote(pr_url, safe='')}))"
            lines[index] = lines[index][:match.end()] + insert + lines[index][match.end():]
            return True
    return False


def main():
    parser = argparse.ArgumentParser(
        description="Turn the file locations in a code-review report into clickable links.",
    )
    parser.add_argument("report", metavar="REPORT", help="the report to change in place")
    parser.add_argument("--repo", required=True, metavar="REPO_PATH", help="the repo's local path")
    parser.add_argument("--pr", metavar="PR_URL", help="someone else's PR on bitbucket.org, github.com or gitlab.com")
    parser.add_argument("--commit", metavar="SHA", help="the PR's head commit")
    args = parser.parse_args()

    if bool(args.pr) != bool(args.commit):
        fail("--pr and --commit go together, and only one of them was given")
    host = None
    if args.pr:
        address = urlsplit(args.pr)
        host = address.hostname
        if host not in PR_HOSTS:
            fail(f"--pr must be a pull request on {' or '.join(PR_HOSTS)}, and {args.pr} is not")
        marker, host_target = PR_HOSTS[host]
        if marker not in address.path:
            fail(f"--pr must be a pull request address (...{marker}N), and {args.pr} is not")
        target = host_target(args.pr.split(marker)[0], args.commit)
    else:
        target = vscode_target(args.repo)

    try:
        with open(args.report, "rb") as handle:
            original = handle.read().decode("utf-8")
    except (OSError, UnicodeDecodeError) as error:
        fail(f"could not read {args.report}: {error}")

    resolve = make_resolver(repo_files(args.repo, args.commit))

    lines = original.split("\n")
    indexes = list(outside_fences(lines))
    linked = 0
    unresolved = []
    for index in indexes:
        if lines[index].startswith(LOCATION_LINES):
            lines[index], count, left = link_line(lines[index], resolve, target)
            linked += count
            if left:
                unresolved.append((index + 1, left))

    pr_link = None
    if host == "bitbucket.org" and OPEN_PR not in original:
        pr_link = add_open_pr_link(lines, indexes, args.pr)

    updated = "\n".join(lines)
    if updated != original:
        try:
            with open(args.report, "wb") as handle:
                handle.write(updated.encode("utf-8"))
        except OSError as error:
            sys.exit(f"error: could not write {args.report}: {error}")

    print(f"locations linked: {linked}")
    if pr_link is True:
        print('added the "open in VS Code" link after the link to the PR')
    if pr_link is False:
        print(f'no link to {args.pr} in the report, so the "open in VS Code" link for the PR was not added')
    if unresolved:
        print("locations left plain, no single file in the repo matches:")
        for number, tokens in unresolved:
            print(f"  report line {number}: " + ", ".join(f"`{token}`" for token in tokens))


if __name__ == "__main__":
    main()
