// Consequential branching modifiers for built-in scenarios
// Each entry maps: scenarioId -> decisionIndex -> previousOutcome -> modifier text

const branchingModifiers = {
  // Scenario 1: Staffing Crisis at Crestview Resort
  1: {
    // Decision 2 modifiers based on Decision 1 outcome
    1: {
      good: {
        0: "Your overtime call brought in two additional agents — the desk is covered and you have bandwidth for VIP planning. ",
        2: "Your team is holding up well. The goodwill you built with the Concierge Manager earlier today gives you one more card to play. ",
      },
      neutral: {
        1: "Your four-agent team is managing but stretched thin. You've been hands-on triaging all morning, which has kept the operation running but left you behind on VIP preparation. ",
      },
      bad: {
        3: "Note: You're currently occupied at the front desk, which limits your options here. Your ability to coordinate proactively is constrained by the position you've put yourself in. ",
      },
    },
    // Decision 3 modifiers based on Decision 2 outcome
    2: {
      good: {
        0: "Your VIP outreach landed well — both guests are arriving with positive expectations. This gives your GM brief a strong opening. ",
        2: "The spa-and-restaurant redirect for VIPs is running smoothly. You have a concrete win to report. ",
      },
      neutral: {
        1: "One VIP room was ready; the other wasn't. The guest was polite but disappointed. It's a mixed update for your GM. ",
      },
      bad: {
        3: "A VIP escalation just consumed 40 minutes of your afternoon. You're now entering the GM conversation behind and reactive. ",
      },
    },
  },

  // Scenario 2: The Upsell at Pinnacle Convention Center
  2: {
    1: {
      good: {
        0: "Your pushback in Sandra's office secured two temp staff and a simplified cocktail menu. You have more resources than expected, but the execution window is still tight. ",
        2: "The afternoon working session with Sandra gave you a simplified cocktail format and one extra staff member. Not ideal, but workable. ",
      },
      neutral: {
        3: "You registered your concern but didn't secure additional resources. You're heading into Friday night with the same team and a bigger workload. ",
      },
      bad: {
        1: "You left Sandra's office with no additional resources and a problem you've absorbed alone. Your team doesn't know what's coming on Friday. This is the position you're managing from now. ",
      },
    },
    2: {
      good: {
        0: "Your adaptive staffing call and proactive communication with the organizer kept the evening on track. The debrief will be a conversation about systems, not about failure. ",
      },
      neutral: {
        2: "Ending cocktails early avoided a service collapse but raised questions. The organizer noticed. ",
        3: "Sandra stepped in and resolved it — but the escalation is part of the story now. ",
      },
      bad: {
        1: "The cocktail reception ran visibly understaffed for 25 minutes. Several guests arrived at dinner already frustrated. The organizer's post-event feedback reflects it. ",
      },
    },
  },

  // Scenario 3: Crisis at Harborstone Resort
  3: {
    1: {
      good: {
        0: "Your public response has shifted the narrative. The guest has DM'd you. News coverage references your statement as a model response. You have momentum and credibility heading into the internal investigation. ",
      },
      neutral: {
        2: "Your brand statement went up quickly but the corporate tone drew some criticism. The guest hasn't responded to the brand account. You have partial control of the narrative. ",
        3: "Your private call with the guest went well, but the public conversation continued without your voice. The narrative partially set itself before your statement followed. ",
      },
      bad: {
        1: "By the time your response went up, the video had 310,000 views and two news segments aired without your comment. The story wrote itself. You're now managing from a position of perceived indifference. ",
      },
    },
    2: {
      good: {
        0: "Your developmental approach with the agent sent a clear cultural signal. Several team members noticed. You're heading into the ownership call with your team aligned and the guest relationship recovered. ",
      },
      neutral: {
        2: "The staffing policy change was the right move, but the agent conversation remains unresolved. The team sees progress but not completion. ",
      },
      bad: {
        1: "The written warning has been processed. Team morale is noticeably lower. Two employees brought it up in their one-on-ones. You're heading into the ownership call with an internal morale issue layered on top of the public one. ",
        3: "The agent has been reassigned and is considering a transfer. The team reads it as punishment. You've added an internal problem to the external one. ",
      },
    },
  },
};

export function getBranchingModifier(scenarioId, decisionIndex, previousSelections, scenario) {
  const scenarioBranches = branchingModifiers[Number(scenarioId)];
  if (!scenarioBranches) return '';

  const decBranches = scenarioBranches[decisionIndex];
  if (!decBranches) return '';

  // Look at the previous decision's outcome
  const prevDecIdx = decisionIndex - 1;
  if (prevDecIdx < 0 || prevDecIdx >= previousSelections.length) return '';

  const prevOptionIdx = previousSelections[prevDecIdx];
  const prevOption = scenario.decisions[prevDecIdx]?.options[prevOptionIdx];
  if (!prevOption) return '';

  const outcome = prevOption.outcome; // 'good', 'neutral', 'bad'
  const modifiers = decBranches[outcome];
  if (!modifiers) return '';

  // Check if there's a specific modifier for this option index
  if (modifiers[prevOptionIdx] !== undefined) return modifiers[prevOptionIdx];

  return '';
}
