---
slug: how-i-work-with-ai-agents-in-2026
title: "How I Work with AI Agents in 2026"
date: '2026-12-03T10:00:00Z'
description: "My workflow with AI agents keeps evolving. Here's an update on how I'm working today, from ephemeral VMs and Agent IAP to what I'm planning next: shorter lifetimes and better network tracking."
tags:
- ai
- security
- self-hosted
- infrastructure
---

I've [written briefly about this before](/2026/09/23/little-snitch-meets-1password-for-ai-agents/), but my workflow keeps evolving. Here's an update on how I'm working today and what I am planning next.

Like most people, I started my journey by copying and pasting code snippets into early ChatGPT. It was extremely tedious and produced what I can best describe as mediocre results. It did, however, give a glimpse into the future. Then came Cursor. We were all blown away. But most of us quickly started to realize how much the "approve command" flow slowed us down. Autonomy, or YOLO mode, was the only way to actually unleash the power of this new tool.

Ever since, the tension has been between giving the agents full autonomy and providing enough safeguards to keep them from wreaking havoc.

The utility of an agent is always directly correlated to the context it is given, be it a codebase, API access, or credentials in general.

Fast forward to today.

We've come a long way from our early ChatGPT days of copy and paste.

But let's start by thinking about where these agents run. We've seen enough evidence by now that the sandboxes in most agents today are basically vaporware. I think it is far better to assume that if you are running, say, Claude Desktop, everything on that machine will be read by Claude. Maybe it isn't entirely true, but it's a far better starting position than assuming the harness is working and being surprised.

So how do you solve for this?

My solution to the problem is to only use ephemeral VMs for my agents. They live for maybe a week or two, then get nuked. I'm using [Terraform](https://developer.hashicorp.com/terraform) and [Ansible](https://docs.ansible.com/) to achieve this, but that's really an implementation detail.

I am then using [Multica](https://multica.ai) (other people use [Hermes](https://hermes-agent.nousresearch.com/)) to schedule my tasks. I like this workflow, as I'm basically managing all my agents on a kanban board and I can use traditional project management to structure my work (such as tasks and sub-tasks). Another nice feature is Autopilot, which gives you the ability to schedule tasks. Nothing new, and there are multiple ways to accomplish this.

This, however, is where it starts to get interesting. As I said before, the utility of an agent is directly correlated to the context.

The first one is Git(Hub/Lab). The way I've solved this is to set up a dedicated SSH key pair on each ephemeral VM. I manually register this in GitHub as both an access and a signing key. This gives me a paper trail for each agent if it were ever to go rogue. As part of this, I also manually sign into Claude and Codex.

Next is credentials in general. My stance here is that any credential leaked to an agent is compromised. Maybe overly paranoid, but better that than naive. To solve this problem, I created [Agent IAP](/projects/agent-iap/). It's an identity-aware proxy that can grant a given agent access to a third-party service, such as an API or MCP. Each agent has its own credentials, and you can also give access to a given agent with time boundaries. For instance, you can give agent5 access to a specific API between 3 and 4 am so that it can perform an automated task. A good example of this is [sbomify Insights](https://insights.sbomify.com/). Every night the database is rebuilt. The agent that does this only has access to push updates during a short window. If it misses that window, a human needs to approve the request. Again, the credentials are never leaked back to the agent.

So where do we go from here to improve things further?

There are two areas I am going to explore next: shorter lifetimes and better network tracking.

What I am looking to do to shorten the lifetime without causing too much overhead is to leverage [ZFS](https://openzfs.org/) snapshots for the nodes. Then I could have them restore to the last snapshot every 24 hours or so, reducing the state further.

The next part is the network. I am already using an isolated VLAN for my agents. They can really only connect to the internet from there. But the internet is big, and I have no audit trail. Without having to go down the DPI path, I'm thinking about going old school with a proxy. There are a few ways to do this. A SOCKS5 proxy gives more flexibility but less auditability. A standard HTTP proxy, like [Squid](https://www.squid-cache.org/), gives a far better audit trail, but comes with the trade-off that we essentially need to inject a CA cert into the workers in order to inspect TLS traffic, which creates its own set of challenges. However, a proxy combined with Agent IAP brings us far closer to the desired state.

Stay tuned for the next update.
