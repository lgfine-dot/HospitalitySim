const scenarios = [
  {
    id: 1,
    title: "The Staffing Crisis at Crestview Resort",
    subtitle: "Front Office Leadership · Luxury Resort · Decision Simulation",
    badge: "Scenario 1 of 3",
    accentColor: "#378ADD",
    protagonist: "Jordan Reeves",
    role: "Front Office Manager",
    property: "Crestview Resort — a 340-room five-star property in the Smoky Mountains",
    intro: "It's the Friday before the Fourth of July weekend — the peak of peak season at Crestview Resort. You are Jordan Reeves, Front Office Manager, three months into the role. At 7:00 AM, your lead supervisor calls in sick. By 8:15 AM, two more front desk agents have texted — a family emergency and a no-call. You are now running a holiday weekend check-in operation with 60% of your scheduled staff. 280 arrivals are expected today. Your General Manager is in back-to-back ownership meetings until noon.",
    scoreLabels: ["Guest experience", "Team morale", "Operational integrity"],
    decisions: [
      {
        id: 1,
        situation: "It's 8:30 AM. You have 4 agents on shift instead of 7. Check-ins begin at 3 PM but early arrivals typically start appearing from 11 AM. Your first call of the day is from housekeeping — they want to know if the room priority list has changed.",
        question: "Decision 1: How do you handle your immediate staffing gap?",
        options: [
          {
            text: "Call off-duty agents and offer overtime to cover the shift",
            scores: [7, 5, 8],
            outcome: "good",
            title: "Proactive but costly",
            detail: "Two agents agree to come in. Coverage improves significantly and check-in runs smoothly. However, you've committed overtime budget without GM approval — a conversation you'll need to have. Team appreciates the effort, though two agents who were called but declined feel slightly pressured."
          },
          {
            text: "Redistribute tasks — have the 4 agents cover check-in, delay non-essential duties",
            scores: [5, 7, 6],
            outcome: "neutral",
            title: "Manageable but stretched",
            detail: "Your team holds together through mid-afternoon but begins showing fatigue by 3 PM when peak arrivals hit. No agent breaks, but response times slow and one guest complaint surfaces about a long wait. Team morale stays solid — you kept it honest and didn't overload anyone."
          },
          {
            text: "Request temporary cross-departmental support from Concierge and Reservations",
            scores: [8, 8, 7],
            outcome: "good",
            title: "Collaborative and resourceful",
            detail: "The Concierge Manager agrees to send two team members for the peak window. Coverage is solid. The cross-departmental goodwill created will pay dividends. Your team sees you as a connector, not just a manager. This is the move senior leaders notice."
          },
          {
            text: "Manage it yourself — take a position at the desk and run the operation",
            scores: [4, 6, 4],
            outcome: "bad",
            title: "Loyal but limiting",
            detail: "You demonstrate commitment, but you're now unavailable for the management decisions the day requires. By early afternoon you're behind on room blocking, VIP coordination, and a group arrival briefing. The team appreciates the gesture but the operation suffers from lack of oversight."
          }
        ]
      },
      {
        id: 2,
        situation: "It's 10:45 AM. Your coverage plan is in place. You now have a list of 14 VIP arrivals today — including two repeat guests who have specifically requested early check-in. Housekeeping has flagged that room turnovers may run 45 minutes behind schedule due to high occupancy from last night.",
        question: "Decision 2: How do you handle the VIP early check-in requests?",
        options: [
          {
            text: "Proactively call both VIP guests before arrival to set expectations and offer a suite upgrade if available",
            scores: [9, 7, 8],
            outcome: "good",
            title: "Anticipatory service",
            detail: "Both guests are surprised and impressed to receive a call before arrival. One accepts an upgrade with enthusiasm. The other declines but appreciates the transparency. Neither guest complains about the delay — in fact, one leaves a glowing comment card. This is textbook luxury hospitality."
          },
          {
            text: "Put their rooms at the top of the housekeeping priority list and hope they're ready in time",
            scores: [5, 6, 5],
            outcome: "neutral",
            title: "Reactive and hopeful",
            detail: "One room is ready just in time. The other isn't — the guest arrives at 1 PM to find their room unavailable with no prior warning. They're polite but clearly disappointed. A missed opportunity to turn a delay into a service moment."
          },
          {
            text: "Offer both VIPs complimentary access to the spa and restaurant while their rooms are prepared",
            scores: [8, 6, 7],
            outcome: "good",
            title: "Experience recovery",
            detail: "Both guests accept graciously. One calls it the best check-in experience they've had. The cost is modest. You've transformed a potential complaint into a memorable interaction — exactly what luxury positioning requires."
          },
          {
            text: "Wait until they arrive and address the situation at the desk",
            scores: [3, 5, 3],
            outcome: "bad",
            title: "Reactive and risky",
            detail: "One VIP arrives at 12:30 PM and is visibly frustrated to learn their room won't be ready for 90 minutes with no warning and no alternative offered. The situation escalates and requires your personal intervention for 40 minutes — time you don't have today."
          }
        ]
      },
      {
        id: 3,
        situation: "It's 11:30 AM. Your GM has a 15-minute break between meetings. You know about the staffing situation, the VIP plan, and one additional issue: a large wedding party (42 rooms) is arriving at 4 PM with a coordinator who has already called twice asking for a dedicated check-in area.",
        question: "Decision 3: What do you communicate to your GM?",
        options: [
          {
            text: "Full briefing: staffing situation, VIP plan, wedding party needs, and the overtime you've committed",
            scores: [8, 9, 9],
            outcome: "good",
            title: "Transparent and complete",
            detail: "Your GM is grateful for the heads-up and immediately allocates an additional resource from the events team for the wedding party check-in. They also pre-approve the overtime. You leave the conversation with more resources and full backing. This is the communication pattern that builds a career."
          },
          {
            text: "Quick update on the staffing coverage only — don't want to overwhelm with details",
            scores: [6, 7, 6],
            outcome: "neutral",
            title: "Partial communication",
            detail: "GM appreciates the update but is caught off guard at 4 PM when the wedding coordinator escalates. They handle it, but later ask why you didn't surface it earlier. No lasting damage, but a missed opportunity to demonstrate judgment."
          },
          {
            text: "Tell the GM everything is under control — you have it handled",
            scores: [4, 5, 3],
            outcome: "bad",
            title: "Overconfident and isolating",
            detail: "The day unfolds better than feared, but by 5 PM the GM has heard about the overtime spend and the wedding coordinator complaint through other channels. They're not angry, but they're no longer certain they have a full picture from you. Trust, once eroded, is slow to rebuild."
          },
          {
            text: "Ask the GM to take over the wedding party coordination directly",
            scores: [5, 4, 5],
            outcome: "neutral",
            title: "Over-escalation",
            detail: "The GM handles it but is surprised you didn't retain ownership. It reads as uncertainty rather than judgment. In a luxury property, the expectation is that department heads own their domain — escalation is for support and resources, not delegation of responsibility."
          }
        ]
      }
    ],
    debrief: {
      title: "Instructor debrief",
      body: "This scenario tests three core leadership competencies that define effective front office management: resource triage under pressure, cross-departmental collaboration, and transparent stakeholder communication. The most common mistake new managers make in this situation is attempting to solve the problem alone — either by absorbing the workload personally or by making staffing decisions without communicating upward. Both erode trust and operational capacity simultaneously. High performers recognize that a staffing crisis at the department level is a property-level problem. Escalating early, even when leadership is occupied, is not a sign of weakness — it is the correct professional judgment. The General Manager cannot deploy resources they don't know are needed. The ideal path through this scenario prioritizes guest transparency over guest surprise, team capacity over individual heroics, and upward communication over self-sufficiency."
    }
  },
  {
    id: 2,
    title: "The Upsell at Pinnacle Convention Center Hotel",
    subtitle: "Food & Beverage Leadership · Convention Property · Decision Simulation",
    badge: "Scenario 2 of 3",
    accentColor: "#BA7517",
    protagonist: "Morgan Ellis",
    role: "Banquet Manager",
    property: "The Pinnacle — a 900-room convention hotel in downtown Nashville",
    intro: "You are Morgan Ellis, Banquet Manager at the Pinnacle — a 900-room convention hotel in downtown Nashville. It's a Tuesday afternoon, three days before a 400-person pharmaceutical sales conference banquet you have been planning for six weeks. Your GM, Sandra Chu, calls you into her office. She has just closed a last-minute add-on with the conference organizer: a pre-dinner cocktail reception for 400 guests, starting 90 minutes before the banquet. Revenue: $28,000. She is visibly pleased. The problem she is leaving to you: your banquet kitchen is already committed to a full setup for the dinner service. You have the same staff, same kitchen, same evening. You know that attempting both at full quality is extremely risky. Sandra's position is clear — the revenue has been accepted and the client has been told yes.",
    scoreLabels: ["Client experience", "GM relationship", "Operational integrity"],
    decisions: [
      {
        id: 1,
        situation: "You are still in Sandra's office. She has just told you the cocktail reception is confirmed and the client has been told yes. You have 72 hours to figure out execution. Sandra is already moving to her next meeting.",
        question: "Decision 1: How do you respond to Sandra in this moment?",
        options: [
          {
            text: "Speak up immediately — tell Sandra the current staffing and kitchen capacity makes both events a serious service risk and ask her to pause before you leave the room",
            scores: [8, 7, 9],
            outcome: "good",
            title: "Direct and professional",
            detail: "Sandra is surprised but respects the pushback. You spend 20 minutes mapping out the specific constraints together. She agrees to approve two additional staff from a temp agency and adjusts the cocktail menu to a simpler format. The conversation is uncomfortable but productive — and Sandra now sees you as someone who leads with facts, not just compliance."
          },
          {
            text: "Accept the decision, say nothing, and go figure it out",
            scores: [4, 6, 3],
            outcome: "bad",
            title: "Compliant but dangerous",
            detail: "You leave with no additional resources and a problem you've silently absorbed. By Thursday your team is stressed, the setup plan is compromised, and you're managing a situation that didn't have to be this hard. When Friday night goes poorly, Sandra has no context for why — because you never gave it to her."
          },
          {
            text: "Ask Sandra for a 30-minute working session later today to walk through the operational constraints before finalizing the plan",
            scores: [7, 8, 7],
            outcome: "good",
            title: "Measured and constructive",
            detail: "Sandra agrees. In the afternoon session you lay out the capacity constraints clearly and collaboratively. She approves a simplified cocktail format and one additional staff member. Not everything you needed, but enough to make the event workable. The relationship stays intact and you've demonstrated operational judgment."
          },
          {
            text: "Express concern briefly but defer to Sandra's decision and start planning immediately",
            scores: [5, 7, 5],
            outcome: "neutral",
            title: "Cautious and deferential",
            detail: "You mention the risk in passing but don't press it. Sandra nods and leaves. You have registered your concern but haven't quantified it or secured any additional support. The event is manageable but tight — you'll spend the next three days problem-solving alone when a 20-minute conversation could have changed your position significantly."
          }
        ]
      },
      {
        id: 2,
        situation: "It's Friday evening. The cocktail reception is underway. Forty minutes in, it's clear the bar service is falling behind — guests are waiting 8-10 minutes for drinks, and two guests have already approached your assistant to complain. The dinner service begins in 50 minutes and your kitchen team needs to start final plating now. You cannot do both at full capacity.",
        question: "Decision 2: How do you manage the service gap in real time?",
        options: [
          {
            text: "Pull two dinner prep staff to support bar service temporarily and adjust the dinner timeline by 15 minutes, informing the conference organizer proactively",
            scores: [8, 7, 8],
            outcome: "good",
            title: "Adaptive and transparent",
            detail: "The bar service recovers within 10 minutes. The organizer appreciates the heads-up on the timeline shift and handles it graciously with her guests. Dinner starts 12 minutes late but is executed cleanly. The overall event lands well. Your proactive communication turns a near-miss into a demonstration of professional composure."
          },
          {
            text: "Push through with current staff — accept slower bar service and protect the dinner timeline",
            scores: [4, 5, 5],
            outcome: "bad",
            title: "Protective but visible",
            detail: "Bar complaints continue for another 25 minutes. Several guests arrive at dinner already frustrated. The dinner itself is well-executed but the evening's arc is set by the cocktail experience. The conference organizer is polite but her post-event survey reflects the slow start. A preventable perception problem."
          },
          {
            text: "Stop cocktail service 20 minutes early and transition guests toward the banquet room",
            scores: [5, 6, 6],
            outcome: "neutral",
            title: "Controlled but blunt",
            detail: "The operational pressure eases immediately and dinner runs perfectly. However, the early close of the reception is noticed and commented on by several guests. The organizer asks about it afterward. You explain the staffing constraint — which opens an honest conversation but also reveals that the add-on was undersupported from the start."
          },
          {
            text: "Ask Sandra to come to the floor and make a call on priorities",
            scores: [6, 5, 4],
            outcome: "neutral",
            title: "Escalation under fire",
            detail: "Sandra arrives, assesses quickly, and makes essentially the same call you would have. The situation resolves but the escalation signals that you weren't able to own the floor in the moment. In high-volume F&B, real-time judgment is the job — Sandra expected you to handle it and is mildly surprised you didn't."
          }
        ]
      },
      {
        id: 3,
        situation: "The event is over. Overall it was a 7 out of 10 — not a failure, but not the standard Pinnacle is known for. The conference organizer has sent a brief email saying the dinner was excellent but the cocktail reception felt understaffed. Sandra has asked you for a debrief Monday morning.",
        question: "Decision 3: How do you approach the Monday debrief with Sandra?",
        options: [
          {
            text: "Present a factual recap: what happened, what the root cause was, what you'd recommend changing for future last-minute add-ons, and what you'd do differently yourself",
            scores: [8, 9, 9],
            outcome: "good",
            title: "Accountable and forward-looking",
            detail: "Sandra listens carefully. She acknowledges that accepting the add-on without an operational review was a mistake on her part. Together you draft a simple policy: any F&B add-on within 96 hours requires a 30-minute operational sign-off before client confirmation. The debrief becomes a systems improvement, not a blame session. Your standing with Sandra is stronger after this conversation than before the event."
          },
          {
            text: "Focus on the positives — the dinner was excellent, the client relationship is intact, revenue was captured",
            scores: [4, 6, 4],
            outcome: "bad",
            title: "Diplomatic but incomplete",
            detail: "Sandra appreciates the tone but senses something is being left unsaid. She asks directly whether the cocktail staffing was adequate. You acknowledge it wasn't. The conversation becomes more awkward than it needed to be — the incomplete framing made a straightforward debrief feel evasive."
          },
          {
            text: "Tell Sandra directly that the add-on should not have been accepted without operational input and that you need that to change going forward",
            scores: [6, 5, 7],
            outcome: "neutral",
            title: "Honest but unbalanced",
            detail: "The feedback is accurate but lands harder than intended. Sandra becomes slightly defensive. The point is made, but the absence of self-reflection in your framing makes it read as blame rather than partnership. A small but real dent in the relationship that a more balanced delivery would have avoided."
          },
          {
            text: "Send a written summary before the meeting covering the event timeline, staffing gaps, and a proposed add-on protocol for Sandra's review",
            scores: [9, 8, 8],
            outcome: "good",
            title: "Prepared and professional",
            detail: "Sandra reads it before the meeting and arrives already aligned on the main points. The debrief takes 15 minutes instead of 45. She adopts your proposed protocol immediately. The written summary also becomes a reference document for the team. This is the move of a manager thinking one level above their current role."
          }
        ]
      }
    ],
    debrief: {
      title: "Instructor debrief",
      body: "This scenario sits at the intersection of three tensions that define F&B leadership in large convention properties: revenue pressure vs. operational reality, managing up with integrity, and owning execution when the decision wasn't yours. The central lesson is that saying yes to revenue is easy — the hard professional skill is quantifying the risk of that yes and communicating it clearly before the commitment is made, or immediately after. Sandra's mistake was accepting the add-on without consulting operations. Morgan's challenge is navigating the consequences without undermining the GM relationship or allowing a service failure to go unaddressed. High-performing F&B managers in this situation do two things well: they push back early with specifics (not opinions), and they take full ownership of execution once a decision is final. The worst outcomes come from silent compliance followed by a service failure that could have been prevented. The ideal path surfaces the risk immediately, proposes a concrete solution set, secures the resources needed, and delivers the event with professionalism — regardless of how the decision was made."
    }
  },
  {
    id: 3,
    title: "Crisis at Harborstone Resort",
    subtitle: "General Manager Leadership · Destination Resort · Decision Simulation",
    badge: "Scenario 3 of 3",
    accentColor: "#993556",
    protagonist: "Alex Mercer",
    role: "General Manager",
    property: "Harborstone Resort — a 220-room luxury destination property on the South Carolina coast",
    intro: "You are Alex Mercer, General Manager of Harborstone Resort — a 220-room luxury destination property on the South Carolina coast. The resort has a 4.6-star average across 1,400 TripAdvisor reviews and a loyal repeat guest base built over 18 years. It is Saturday morning. Your Director of Marketing forwards you a TikTok video posted 14 hours ago by a guest with 280,000 followers. The video shows a guest room with visible mold on the bathroom ceiling, a broken AC unit, and a front desk agent appearing dismissive when the guest requested a room change. The caption reads: 'Do NOT stay at Harborstone Resort. Spent $850/night for THIS.' The video has 180,000 views, 4,200 shares, and is accelerating. Three local news outlets have already reached out for comment. Your ownership group has seen it. You have not yet spoken to the guest, the front desk agent, or your Director of Marketing about a response strategy.",
    socialPost: {
      handle: "@travelwithkira · 280K followers",
      text: "\"Do NOT stay at Harborstone Resort. Spent $850/night for THIS.\" [video: mold, broken AC, dismissive staff] #HotelFail #Harborstone #TravelWarning",
      meta: "180,000 views · 4,200 shares · 14 hours ago · still climbing"
    },
    scoreLabels: ["Brand reputation", "Guest trust", "Team integrity"],
    decisions: [
      {
        id: 1,
        situation: "It is 9:00 AM Saturday. The video has been live for 14 hours and is still climbing. Three news outlets are waiting for comment. Your ownership group has texted asking what your response plan is. You have not yet verified the facts on the ground — you don't know yet if the room condition and the agent interaction are accurately represented in the video.",
        question: "Decision 1: What is your first public move?",
        options: [
          {
            text: "Post a public response within the hour acknowledging the guest's experience, stating you are personally investigating, and inviting the guest to contact you directly — without admitting or denying specifics",
            scores: [9, 9, 7],
            outcome: "good",
            title: "Accountable and measured",
            detail: "The response is live within 90 minutes and is shared nearly as widely as the original video. Comments shift noticeably — guests and observers praise the GM's personal tone and transparency. The news outlets reference your statement in their coverage, framing it as a responsive property. The guest DMs you within two hours. You have not admitted fault on specifics you haven't verified — but you've owned the experience, which is what the audience needed to see."
          },
          {
            text: "Wait until you've spoken to the agent and inspected the room before saying anything publicly — you won't comment on something you haven't verified",
            scores: [4, 5, 6],
            outcome: "bad",
            title: "Cautious but costly",
            detail: "By the time you're ready to respond — early afternoon — the video has 310,000 views and two news segments have aired without your comment. The silence is interpreted as indifference. Your eventual response is factually stronger but emotionally too late. The story has already written itself without your voice in it."
          },
          {
            text: "Have your Director of Marketing post a generic brand statement expressing commitment to quality and promising to look into the matter",
            scores: [5, 6, 5],
            outcome: "neutral",
            title: "Safe but impersonal",
            detail: "The statement goes up quickly, which helps. But the corporate tone reads as deflection to many commenters. Several replies call out the absence of a personal voice from leadership. The guest does not respond to the brand account. A missed opportunity to demonstrate that a real person is at the helm."
          },
          {
            text: "Call the guest directly before posting anything publicly — resolve it privately first",
            scores: [6, 7, 6],
            outcome: "neutral",
            title: "Relational but incomplete",
            detail: "The guest appreciates the personal call and agrees to discuss. However the public conversation continues without any signal that Harborstone is responding. By the time a public statement follows the call, the narrative has partially set. The private resolution is the right instinct — the timing sequence needed adjustment."
          }
        ]
      },
      {
        id: 2,
        situation: "It is Sunday morning. You have now spoken to the guest, inspected the room personally (the mold and AC issues were real, though less severe than the video suggested), and reviewed the security footage of the front desk interaction. The footage shows the agent was visibly rushed and abrupt — not malicious, but clearly below your service standard. The agent is a three-year employee with a previously clean record who was working a double shift that day due to a staffing shortage.",
        question: "Decision 2: How do you handle the front desk agent internally?",
        options: [
          {
            text: "Meet privately with the agent — acknowledge the context of the double shift, be direct about the service standard gap, and create a development plan together rather than a disciplinary one",
            scores: [7, 8, 9],
            outcome: "good",
            title: "Contextual and developmental",
            detail: "The agent is visibly relieved not to be scapegoated and takes full ownership of the interaction in your conversation. You document the meeting and add a note about the systemic staffing issue that contributed to it. The agent returns to the floor motivated. Several colleagues notice the approach and your handling becomes a quiet signal about the culture you're building."
          },
          {
            text: "Issue a formal written warning — the interaction was captured on video and seen by hundreds of thousands of people, and there must be a documented consequence",
            scores: [4, 5, 4],
            outcome: "bad",
            title: "Punitive without context",
            detail: "The warning is processed. The agent complies but morale drops visibly — colleagues are aware of what happened and feel the punishment ignored the double-shift context. Two team members mention it in their next one-on-ones. A culture where systemic failures land on individual employees is one where people eventually stop taking ownership at all."
          },
          {
            text: "Address the staffing policy first — fix the system that put the agent in that position before addressing the individual behavior",
            scores: [6, 7, 7],
            outcome: "neutral",
            title: "Systemic but incomplete",
            detail: "Your instinct is right and the staffing policy change is overdue. However, the agent still needs a direct conversation about the specific interaction — separating the systemic fix from the individual feedback leaves both unresolved in different ways. The team sees the policy change as positive but notices the individual conversation never happened."
          },
          {
            text: "Reassign the agent temporarily to a back-of-house role while the public attention is still high, then reassess",
            scores: [3, 4, 5],
            outcome: "bad",
            title: "Reactive and damaging",
            detail: "The reassignment reads internally as punishment regardless of how it's framed. The agent requests a transfer within two weeks and leaves the property within the month. You've lost a three-year employee with a clean record to a situation that was significantly driven by a scheduling failure. The cost — in morale, recruiting, and training — far exceeds the risk you were managing."
          }
        ]
      },
      {
        id: 3,
        situation: "It is Monday. The immediate crisis has passed. The guest has accepted a complimentary return stay and posted a follow-up video acknowledging Harborstone's personal response — it has 40,000 views. The news stories have faded. Your ownership group wants a call this afternoon. You now have the opportunity to shape what Harborstone does differently going forward.",
        question: "Decision 3: What do you present to ownership as your response to this crisis?",
        options: [
          {
            text: "A three-part plan: a preventive maintenance audit of all rooms, a guest recovery training refresh for front desk staff, and a social media response protocol so the next crisis is handled faster",
            scores: [9, 8, 9],
            outcome: "good",
            title: "Systemic and credible",
            detail: "Ownership is impressed by the specificity and the forward focus. The audit surfaces two other rooms with minor maintenance issues that are resolved before guest impact. The training refresh becomes a quarterly practice. The social media protocol is tested six months later when a minor complaint surfaces — it's handled in under two hours with no escalation. The crisis becomes the origin story of a stronger operation."
          },
          {
            text: "A guest satisfaction investment: upgrade the in-room technology, refresh the bathroom fixtures in 40 rooms, and launch a loyalty program for repeat guests",
            scores: [6, 7, 5],
            outcome: "neutral",
            title: "Guest-focused but surface-level",
            detail: "Ownership approves the investment and guests notice the upgrades. However the underlying maintenance inspection cadence and service recovery training gaps remain unaddressed. Eighteen months later a similar — though smaller — incident surfaces. The pattern suggests the root cause was never treated, only the symptoms."
          },
          {
            text: "Present the guest's follow-up video as evidence the crisis is resolved and recommend no structural changes — the team handled it well",
            scores: [3, 4, 3],
            outcome: "bad",
            title: "Complacent and short-sighted",
            detail: "Ownership accepts the framing but one board member asks pointedly whether anything has changed operationally. The honest answer is no. The follow-up video masked the absence of a real response. Within a year the property faces another social media incident — this time without the goodwill reserve that saved Harborstone the first time."
          },
          {
            text: "Recommend hiring a dedicated reputation management firm and a PR consultant to monitor and respond to future social media activity",
            scores: [5, 6, 6],
            outcome: "neutral",
            title: "Outsourced and passive",
            detail: "The firm adds monitoring value and response speed improves. But ownership and your team both sense that the solution is external rather than cultural. The most powerful reputation management for a destination resort is operational excellence and genuine guest relationships — neither of which a PR firm can substitute for. A reasonable tactical addition, but insufficient as a strategic response."
          }
        ]
      }
    ],
    debrief: {
      title: "Instructor debrief",
      body: "This scenario tests the three competencies that define GM-level crisis leadership: speed and tone of public response, fact-finding before judgment, and turning a crisis into a credibility moment. The most common mistake in social media crises is defaulting to one of two extremes — either immediate defensive denial or complete silence while gathering facts. Both feed the algorithm. The viral window for a post like this is 48–72 hours. A GM who responds within that window with humanity, specificity, and accountability almost always recovers. A GM who waits for legal clearance or corporate guidance typically watches the story grow. The internal investigation dimension is equally important. Blaming the front desk agent publicly before understanding the full context is a leadership failure — agents rarely behave poorly in isolation. The question behind the question is always: what system, training gap, or cultural norm allowed this interaction to happen? The ideal GM in this scenario acknowledges the guest's experience publicly and immediately, investigates internally without prejudging, and closes the loop with both the guest and the public in a way that demonstrates the resort's values — not just its policies."
    }
  }
];

export default scenarios;
