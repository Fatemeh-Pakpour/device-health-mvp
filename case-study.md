# Case Study

**Frontend Software Engineer case: Device Health · Trackunit**

**3 to 4 hours · 5 working days · 60 minute session**

Hi, and thanks for spending time on this.

At Trackunit we connect construction. More than 1.25 million IoT devices sit on excavators, telehandlers, lifts and generators, and more than 10,000 people use our web apps every day to keep those machines working. Team Smart CAN builds the tools that tell customers when a device or a machine is not healthy, and what to do about it.

This case is a small, realistic slice of that work. It is not a trick and it is not an exam. We want to see how you build something useful in a short time, and above all why you made the choices you made.

## The situation

Jonas is a fleet manager at a rental company. He has 240 machines spread across sites in Europe. Every morning he opens Device Health to answer one question:

> “Which of my machines have a problem right now, and which one should I deal with first?”

Today that answer is buried. Your job is to build the first version of a screen that gives it to him.

## What to build (the MVP)

A React + TypeScript web app that uses the provided fake API (`mockApi.ts`) and does the following:

1. Loads the fleet with `fetchDevices()`. The API is slow and fails now and then, like real networks. Handle loading, errors (with a way to retry) and the case where nothing matches.
2. Lists the devices that have at least one open issue. For each one, show at least: asset name, serial number, device model, the most severe open issue, the number of open issues, and when the device was last seen.
3. Lets Jonas narrow the list with a text search (asset name or serial number) and a severity filter.
4. Puts the most important devices first by default. You decide what “most important” means. Tell us why.
5. Shows the details of one device (a panel, a modal or a page, your choice) with all its issues, each with its message and suggested action.
6. Has a few tests on the parts you think matter most. We don’t want coverage numbers. We want to know why you tested what you tested.

## Ground rules

- **Time:** aim for 3 to 4 hours. Please don’t go far beyond that. If you run out of time, stop and write down what you would do next. That is useful to us, not a failure.
- **Deadline:** 5 working days from when you receive the case. Tell us roughly how long you spent.
- **Stack:** React and TypeScript are required. Everything else is your call (Vite, Next, a UI library, React Query, a CSS approach, a test runner). For every library you add, write one line on why.
- **Data:** use the files in the starter kit and call the data through `mockApi.ts`, as if it were a real backend. `types.ts` describes what the backend team says the API returns.
- **AI tools:** welcome. Copilot, Cursor, Claude, ChatGPT, whatever you normally use. The rule is simple: you must be able to explain every line you hand in, and in the review we will ask you to change some of it live. Tell us in the README where AI helped and where you disagreed with it.
- **Design:** there are no mockups on purpose. Clean and usable beats pretty. Treat it as a UX decision you get to explain.
- **Questions:** if something is unclear, ask us. If you can’t wait for an answer, make an assumption, write it down and move on. That is also how we work day to day.

## What to hand in

- A Git repository (GitHub, GitLab or a zip including the `.git` folder). Please don’t squash your commits. We like to see how the work grew.
- A README in the repo with these sections. Short bullet points are fine.

```markdown
## How to run it
## What I built
## Decisions I made and why (structure, state, default ordering, libraries, anything you weighed up)
## What I cut, and why
## Things in the data that surprised me
## Testing: what I tested and why
## How I used AI (tools, what for, what you changed or threw away)
## If I had 2 more days / 2 more weeks
## Time spent
```

## What happens next

You will present your case in a 60 minute session with the hiring manager and one or two engineers from the team:

| Time | What |
|---|---|
| 3 min | Hellos and how the hour works |
| 10 min | You demo the app and talk us through it |
| 25 min | We talk about your decisions and trade-offs |
| 15 min | A small change to your own code, together, live. You drive. AI tools allowed, just think out loud |
| 7 min | Your questions for us |

No need to prepare slides. Your app and your README are the presentation.

## What we look at

- **Results:** does it work, and does it answer Jonas’s question?
- **Quality:** is the code easy to read, change and trust?
- **Delivery:** did you scope sensibly and finish what you started?
- **Reasoning:** can you explain your choices, including the ones you would make differently now?

We don’t expect perfection. We expect honesty about what is good, what is rough and what you would do next.

Good luck, and have fun with it.

All data in this case is fictional. Please don’t put real customer data or personal information in your repository.
