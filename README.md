# abid-skills

Claude Code skills for planning, reviewing and understanding code, plus the small CLIs they call.

## Install

Clone the repo, then link the skills you want into `~/.claude/skills/`. Link `shared/` too: several skills read it through `../shared/`.

```bash
git clone https://github.com/abetss/abid-skills.git
cd abid-skills
for d in skills/*/; do ln -s "$PWD/$d" ~/.claude/skills/; done   # all skills
ln -s "$PWD/skills/plan-prep" ~/.claude/skills/                    # or one at a time
```

Copy the folders instead of linking them if you want to edit them without touching the repo.

## Scripts

- `scripts/skill-tools`: resolves a skill's `agents-config.yaml` and checks skill links. Needs Node 22.18+. Set up once with `cd scripts/skill-tools && npm install && npm run link`, with `~/.local/bin` on your `PATH`.
- `scripts/bb-get`: read-only Bitbucket Cloud API client. Set `BITBUCKET_WORKSPACE` and `BITBUCKET_USER`, and put an API token in `~/.config/bitbucket/token`.

## Layout

```text
skills/<skill>/     # one folder per skill
skills/shared/      # files several skills share
scripts/            # CLIs the skills call
v1/                 # snapshot of the v1 release (also on the v1 branch)
workflows/          # cheat sheets written for the v1 skills
```
