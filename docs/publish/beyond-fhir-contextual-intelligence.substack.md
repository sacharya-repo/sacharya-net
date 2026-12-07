<!--
Substack paste file. Not part of the public website.

Post title: Beyond FHIR: From Healthcare Interoperability to Contextual Intelligence
Canonical URL: https://www.sacharya.net/writing/beyond-fhir-contextual-intelligence
The personal site is the canonical URL. Do not point canonical at Substack.
Substack article permalink: not yet available. Do not invent one.
Author newsletter homepage, if a publication link is needed before the article URL exists: https://shantanua.substack.com/
Figures: upload the PNGs in docs/publish/figures/ at the HTML comments below.
-->

*Healthcare in the Agentic Era — Part 1*

**Why the next frontier of healthcare interoperability is turning connected data into meaningful, trusted and actionable intelligence.**

## Introduction

Over the years, working across healthcare technology and enterprise architecture, I have seen the industry make considerable progress in how it collects, processes and exchanges information. We have moved from point-to-point integrations and batch-oriented exchanges to standardized APIs, cloud-native data platforms and increasingly event-driven architectures.

Standards such as HL7 FHIR have brought much-needed consistency to healthcare information exchange. Regulatory initiatives have further accelerated the adoption of interoperability capabilities across payers, providers and other participants in the healthcare ecosystem.

Yet, despite these advancements, some fundamental challenges remain.

Healthcare organizations continue to struggle with fragmented information, inconsistent interpretations of data, administrative complexity and the rising cost of care.

As we enter an era where AI agents are expected to participate in increasingly complex enterprise workflows, I believe we need to revisit what we mean by interoperability.

Is the ability to exchange information sufficient? Or should interoperability also enable systems to understand the information, establish its relevance to a particular situation and determine what actions can appropriately be taken?

This distinction becomes particularly important when we move from systems that primarily process information to systems that can act on it.

## 1. Interoperability: How far have we come?

Healthcare interoperability has evolved considerably over the past few decades.

From HL7 messaging and X12 transactions to clinical document exchange and FHIR-based APIs, the industry has progressively standardized how information moves across organizational and technological boundaries.

The CMS Interoperability and Prior Authorization Final Rule (CMS-0057-F) represents another significant milestone in this journey. For impacted payers, major API requirements generally begin in January 2027, further enabling information exchange between payers, providers and patients.

These investments create an opportunity that extends beyond regulatory compliance.

However, interoperability standards coexist with decades of enterprise technology investments. Healthcare organizations operate across mainframes, legacy claims platforms, clinical systems, enterprise data warehouses, cloud data platforms and specialized applications.

Each of these environments has evolved its own data models, business rules, operational processes and interpretations of information.

Standardizing the interfaces through which information is exchanged does not necessarily reconcile all these differences.

FHIR provides a foundation for representing and exchanging healthcare information, including meaningful resource definitions and terminology bindings. But enterprise-specific business semantics, operational constraints, temporal relationships and decision policies often extend beyond what an exchange standard is designed to address.

The challenge is not a limitation of FHIR itself. It is the expectation that interoperability at the exchange layer will automatically translate into interoperability at the decision layer.

## 2. From exchanging information to understanding it

Consider something as fundamental as determining whether a healthcare service is covered.

The answer may depend on:

- The member's eligibility on the date of service.
- The applicable benefit plan and its effective dates.
- The provider's network participation.
- The diagnosis and procedure involved.
- Prior authorization requirements.
- Coordination of benefits.
- Applicable clinical and administrative policies.

Each piece of information may originate from a different system. Some may change over time, and others may be corrected retrospectively.

Even if all these systems expose standardized APIs, the consuming application must still understand the relationships between these different pieces of information.

Traditionally, we have addressed this challenge by embedding business logic within applications, integration services, transformation pipelines and analytical platforms.

Over time, however, this creates multiple implementations of similar business concepts. A claims platform, a member portal, a care management application and an AI assistant may each construct their own interpretation of eligibility, coverage or provider participation.

The result is not necessarily a lack of data. It is a lack of consistently shared meaning.

This is where I see an increasingly important role for enterprise semantic infrastructure.

A semantic layer should not be viewed merely as a mechanism for simplifying analytical queries. In a healthcare enterprise, it can provide a shared representation of business concepts, relationships, definitions and constraints that can be consumed by both traditional applications and AI agents.

But shared meaning alone is not enough.

We also need context.

## 3. Semantics and context are not the same

Although the terms are often used interchangeably, I see an important distinction between semantics and context.

Semantics establishes what information means.

Context establishes what that information means for a particular decision, at a particular point in time, under a particular set of circumstances.

For example, a semantic representation may establish the relationship between a member, a benefit plan, a provider and a healthcare service.

Context determines which benefit plan was applicable on the date of service, whether the provider participated in the relevant network at that time, whether the information is sufficiently current and whether the consuming system is permitted to use it.

A useful enterprise context capability must therefore address several dimensions:

- **Business meaning:** Consistent definitions and relationships across systems.
- **Temporal relevance:** When information was valid, recorded or subsequently corrected.
- **Provenance:** Where information originated and how it was derived.
- **Trust:** Whether the information is sufficiently reliable for the intended decision.
- **Purpose:** Why the information is being accessed.
- **Authority:** What the consuming application or agent is permitted to do.

These dimensions become increasingly consequential as AI agents move beyond answering questions and begin participating in operational workflows.

An agent can retrieve information, reason over it and generate a plausible recommendation. But plausibility is not the same as correctness, and correctness does not automatically confer authority to act.

## 4. Why this matters: A cost-of-care perspective

Let us consider a hypothetical patient who has recently been discharged from hospital following treatment for congestive heart failure.

The hospital has prepared a discharge plan. The patient has been prescribed medication and advised to attend a follow-up appointment.

The healthcare payer may have access to clinical information, eligibility details, benefit coverage, claims history and care management records. Other participants in the healthcare ecosystem may hold information about prescriptions, appointment availability and barriers to accessing care.

Individually, each organization may have a reasonably sophisticated technology platform.

Collectively, however, the information needed to coordinate the patient's care may remain fragmented.

Consider the following questions:

- Has the patient been able to schedule the recommended follow-up appointment?
- Is the prescribed medication affordable under the patient's current benefit plan?
- Has the prescription been filled?
- Is the recommended provider participating in the applicable network?
- Does the patient have access to transportation?
- Has another care management team already initiated an intervention?

These are not exclusively clinical questions. They span clinical, financial, administrative and social dimensions of healthcare.

Answering them requires more than retrieving a collection of documents or invoking a series of APIs. It requires understanding how the information relates to the patient, the episode of care and the decisions that need to be made.

<!-- Figure 1. When pasting into Substack, upload docs/publish/figures/cost-of-care-context.png here. Keep the alt text. -->

![Four information domains contribute to patient-specific context. Clinical: discharge plans and treatment information. Financial: benefits and cost-sharing. Operational: provider networks and scheduling. Social: access and transportation. That context supports governed care coordination by AI agents and human care management teams. Potential outcomes: timely care, lower administrative burden and improved affordability.](figures/cost-of-care-context.png)

**Figure 1. Connecting context to the cost of care**

*Clinical, financial, operational and social information contribute to patient-specific context. That context supports governed care coordination by AI agents and human care management teams, with potential outcomes of timely care, lower administrative burden and improved affordability.*

An AI-enabled care coordination capability could potentially identify gaps, assemble relevant evidence and recommend appropriate interventions. Subject to authorization and policy, it could also assist with activities such as appointment coordination or routing a case to a care manager.

However, such a capability must recognize incomplete or conflicting information. It must respect patient privacy, clinical boundaries and organizational responsibilities.

It should not independently modify treatment plans or make unauthorized coverage decisions.

The potential economic value is not simply in automating existing tasks. It is in enabling more timely and better-informed coordination that may help avoid unnecessary utilization, reduce administrative effort and improve the patient experience.

Whether those benefits materialize must ultimately be established through measurement, including clinical quality and patient outcomes.

## 5. An interoperability-to-intelligence continuum

I propose looking at healthcare interoperability through five complementary architectural capabilities.

| Capability | Fundamental question |
|---|---|
| Data interoperability | Can information be exchanged across systems? |
| Semantic interoperability | Can information be interpreted consistently? |
| Contextual intelligence | Is the information relevant, trustworthy and valid for the intended decision? |
| Governed action | Can an application or AI agent act within authorized boundaries? |
| Business outcomes | Does the resulting action improve healthcare affordability, quality or experience? |

These capabilities form what I refer to as an **Interoperability-to-Intelligence Continuum**.

<!-- Figure 2. When pasting into Substack, upload docs/publish/figures/interoperability-continuum.png here. Keep the alt text. -->

![A stack of five complementary capabilities, read from the foundation upward: data interoperability (FHIR, HL7, X12, APIs and events); semantic interoperability (shared concepts, relationships and business rules); contextual intelligence (provenance, time, trust and purpose); governed action (agents, applications and human oversight); and healthcare outcomes (affordability, quality and experience). Architectural view, not a maturity model.](figures/interoperability-continuum.png)

**Figure 2. Interoperability-to-Intelligence Continuum**

*Five complementary capabilities, read from the foundation upward: exchange, shared meaning, trusted context, governed action and healthcare outcomes. An architectural view, not a maturity model.*

The intent is not to replace existing interoperability standards or imply that every enterprise must progress through a rigid sequence of maturity levels.

Rather, it is to recognize the additional architectural responsibilities that emerge when interoperable information becomes the foundation for intelligent and potentially autonomous systems.

At the foundation are standards, APIs and event-driven integration capabilities.

Above this foundation, semantic infrastructure establishes shared meaning across heterogeneous information sources.

Contextual intelligence brings together relevant information, its provenance, temporal validity and applicable policies for a specific decision.

Governed action establishes the boundaries within which applications and AI agents can operate, including human oversight where necessary.

Finally, business outcomes provide the feedback needed to determine whether these capabilities are delivering meaningful value.

Without that final connection, we risk measuring the success of interoperability through the number of APIs deployed or transactions exchanged, and the success of AI through the number of agents implemented.

Neither necessarily tells us whether healthcare has become more affordable, accessible or effective.

## 6. Context as shared enterprise infrastructure

One of my concerns with the current wave of enterprise AI adoption is the tendency to construct context independently for each AI use case.

An organization may build one retrieval pipeline for a member-facing assistant, another for claims operations, another for care management and yet another for a provider-facing application.

Each initiative may be individually successful.

But at enterprise scale, this approach can introduce duplication in data integration, semantic reconciliation, policy interpretation, context curation and ongoing maintenance.

It can also create inconsistencies in how different agents understand the same business concepts.

Healthcare enterprises should therefore consider whether certain context capabilities belong in shared architectural infrastructure rather than exclusively within individual applications.

This does not mean creating a single centralized repository containing every piece of enterprise information.

In a hybrid, multi-cloud healthcare ecosystem, a federated approach may be more practical. Information can remain within appropriate systems of record while shared semantic definitions, metadata, provenance, access policies and context services enable consistent consumption.

Such an architecture could serve both traditional applications and AI agents.

<!-- Figure 3. When pasting into Substack, upload docs/publish/figures/context-infrastructure.png here. Keep the alt text. -->

![Traditional applications, analytics and AI agents consume shared semantic and context services: business semantics, context assembly, provenance and temporal validity, and policy and validation. Federated integration connects those services to mainframes, clinical systems, cloud data platforms and payer systems.](figures/context-infrastructure.png)

**Figure 3. Context as enterprise infrastructure**

*Traditional applications, analytics and AI agents consume shared semantic and context services. Federated integration connects those services to mainframes, clinical systems, cloud data platforms and payer systems.*

The architectural objective is not simply to provide more information to an AI model. It is to provide the right information, with the right meaning, at the right time, for an authorized purpose.

## 7. Moving from technology metrics to healthcare outcomes

Ultimately, healthcare technology investments need to be evaluated in terms of the outcomes they enable.

For interoperability and agentic AI, I believe this requires looking beyond conventional technology metrics.

We should also be asking:

- Are we reducing the time required to coordinate care?
- Are we identifying avoidable gaps in care earlier?
- Are we reducing unnecessary administrative interactions?
- Are we improving the consistency of benefit and coverage interpretations?
- Are we reducing the recurring cost of reconstructing context across applications?
- Are we improving healthcare affordability without compromising quality, access or patient safety?

These questions also highlight an economic dimension of context that deserves greater attention.

Context is not free. Acquiring, integrating, reconciling, validating and maintaining information requires considerable investment.

As organizations introduce more AI agents, the cost of constructing and maintaining reliable context may become an increasingly significant component of enterprise AI economics.

Understanding this cost, and determining where context can be safely reused, will be important to establishing the long-term value of agentic AI.

I intend to explore this dimension in a subsequent article.

## Closing thoughts

Healthcare interoperability has created an important foundation for a more connected healthcare ecosystem.

Agentic AI presents an opportunity to build upon that foundation, but it also exposes architectural challenges that standardized information exchange alone cannot resolve.

The next frontier, in my view, is the ability to transform interoperable information into shared meaning, trusted context and appropriately governed action.

FHIR and other interoperability standards remain essential to this journey. The question is how we complement them with the enterprise capabilities needed to translate connected information into better decisions.

As healthcare organizations navigate the transition towards increasingly intelligent and autonomous systems, the measure of success should not be the sophistication of the technology itself.

It should be whether that technology contributes to better care, improved experiences and a more sustainable healthcare ecosystem.

---

## About this series

*Healthcare in the Agentic Era* explores the intersection of healthcare enterprise architecture, interoperability, semantic infrastructure, contextual intelligence and governed AI autonomy.

The series examines how these capabilities can contribute to addressing some of healthcare's most persistent challenges, including fragmentation, administrative complexity and the cost of care.

**Coming next:** The Missing Semantic Layer in Healthcare AI — Designing Shared Context Across a Fragmented Enterprise.

## References and further reading

1. Centers for Medicare & Medicaid Services — [CMS Interoperability and Prior Authorization Final Rule (CMS-0057-F)](https://www.cms.gov/initiatives/burden-reduction/overview/interoperability/policies-regulations/cms-interoperability-prior-authorization-final-rule-cms-0057-f).
2. HL7 International — [FHIR Release 4 Specification](https://hl7.org/fhir/R4/).
3. HL7 International — [Da Vinci Project](https://www.hl7.org/about/davinci/).
4. SNOMED International — [SNOMED CT](https://www.snomed.org/).
5. World Wide Web Consortium — [PROV-O: The PROV Ontology](https://www.w3.org/TR/prov-o/).
6. OHDSI — [Healthcare Data Standardization](https://www.ohdsi.org/data-standardization/).

*The perspectives expressed in this article are my own and do not necessarily represent those of my employer or its clients. The healthcare scenario is hypothetical and is intended to illustrate architectural considerations.*
