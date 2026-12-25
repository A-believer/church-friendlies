import type { LawEpisode } from "./law-content";

type Collection = { description: string; episodes: LawEpisode[] };
const rows = (data: [number, number, string, string, string][]): LawEpisode[] =>
  data.map(([start, end, title, summary, lesson]) => ({ start, end, title, summary, lesson }));

export const poetryWisdomContent: Record<string, Collection> = {
  Job: { description: "A searching poetic dialogue about suffering, justice and the limits of human understanding.", episodes: rows([
    [1, 2, "Job’s Loss and Lament", "Job loses his children, wealth and health, yet refuses the simple claim that suffering proves guilt.", "The opening establishes the distance between Job’s suffering and the heavenly scene unknown to him."],
    [3, 27, "Job and His Friends Argue", "Job’s friends defend a strict link between wrongdoing and suffering. Job protests, remembers his life and demands a hearing.", "The friends’ confident explanations fail to account for the complexity of Job’s experience."],
    [28, 42, "Wisdom, Encounter and Restoration", "A poem asks where wisdom is found. God answers from the whirlwind, Job responds, and the friends are corrected.", "The ending challenges human certainty while affirming that Job’s honest lament was heard."]
  ]) },
  Psalms: { description: "Prayers and songs of praise, lament, thanksgiving, wisdom and hope.", episodes: rows([
    [1, 41, "Two Ways and Personal Prayer", "The first collection contrasts the way of the righteous and wicked, then moves through prayers of trust, danger and praise.", "The opening psalms frame prayer as both reflection on God’s instruction and honest speech in trouble."],
    [42, 72, "Longing, Kingship and a Hope for Justice", "Songs voice longing for God, celebrate divine reign and pray for a king who defends the poor.", "Worship holds grief and political hope together, looking for justice beyond present distress."],
    [73, 106, "Wrestling with Injustice and Remembering", "The collection faces the prosperity of the wicked, remembers Israel’s history and repeatedly calls the people to give thanks.", "Remembering past deliverance becomes a resource for faith during confusion and failure."],
    [107, 150, "Thanksgiving and Hallelujah", "Songs celebrate rescue, covenant love, the pilgrimage to Jerusalem and praise from all creation.", "The Psalter closes by widening praise until every living thing is called to praise God."]
  ]) },
  Proverbs: { description: "Wisdom sayings about reverence, speech, work, relationships and just living.", episodes: rows([
    [1, 9, "Wisdom Calls in the Streets", "A parent urges a learner to seek wisdom, resist violence and listen to Wisdom’s public invitation.", "Reverence for the Lord is the beginning of knowledge, while choices shape a life’s direction."],
    [10, 24, "Sayings for Everyday Decisions", "Short proverbs contrast wise and foolish speech, diligence and laziness, honesty and deceit, humility and pride.", "Wisdom becomes visible in habits, words and treatment of neighbors."],
    [25, 31, "Counsel for Leaders and Households", "Collected sayings address self-control and leadership; the book closes with teachings to a king and a portrait of a capable woman.", "The closing poems value discernment, generosity, courage and work that benefits a household and community."]
  ]) },
  Ecclesiastes: { description: "A reflective search for meaning, mortality and joy in ordinary life.", episodes: rows([
    [1, 4, "The Limits of Achievement", "The Teacher examines work, wisdom, pleasure and injustice, finding that human striving cannot secure lasting control.", "The poem’s cycles and observations expose the limits of ambition and certainty."],
    [5, 8, "Receiving Life and Facing Power", "The Teacher counsels reverence, warns about wealth and considers the unevenness of justice and human knowledge.", "Humility matters because people cannot master the full pattern of events."],
    [9, 12, "Living Fully in the Face of Death", "The Teacher urges enjoyment of life’s gifts, reflects on aging and closes with a call to reverence and accountability.", "Knowing life is finite can deepen attention to its ordinary gifts and responsibilities."]
  ]) },
  "Song of Solomon": { description: "Love poetry celebrating desire, mutual delight and the beloved’s dignity.", episodes: rows([
    [1, 4, "The Beloveds Praise One Another", "The woman and her beloved exchange longing and praise, delighting in one another’s presence and beauty.", "The poems give voice to mutual desire and honor within an intimate relationship."],
    [5, 8, "Searching, Reunion and Love’s Strength", "Separation prompts a search and reunion. The lovers praise one another and celebrate love as a powerful bond.", "The closing poetry presents love as precious, resilient and not something to be bought."]
  ]) },
};

export const propheticContent: Record<string, Collection> = {
  Isaiah: { description: "Oracles of judgment, hope and comfort, from Jerusalem’s crisis to a renewed creation.", episodes: rows([
    [1, 12, "Judah Challenged and a Child Promised", "Isaiah confronts injustice and empty worship, announces judgment and shares visions of peace and a coming ruler.", "The opening pairs a call to turn from injustice with hope for a transformed community."],
    [13, 39, "Nations, Trust and Jerusalem’s Crisis", "Oracles address surrounding nations. Isaiah urges trust rather than political alliances as Assyria threatens Jerusalem.", "The narratives and oracles test whether Judah will rely on God amid imperial pressure."],
    [40, 55, "Comfort and the Servant’s Mission", "A message of comfort announces a new exodus, speaks of the Lord’s servant and invites the thirsty to receive freely.", "Hope for return is joined to a vocation of justice and light for the nations."],
    [56, 66, "A Renewed People and New Creation", "The final visions call for justice and true worship, welcome outsiders and look toward new heavens and a new earth.", "The book’s horizon is a renewed community where worship and daily justice belong together."]
  ]) },
  Jeremiah: { description: "Jeremiah’s warnings, laments and promises through Judah’s final years and exile.", episodes: rows([
    [1, 10, "The Prophet Called to Speak", "Jeremiah is appointed to speak to nations and kingdoms, confronting Judah’s unfaithfulness and misplaced confidence.", "The call asks the prophet to speak truth even when the message is unwelcome."],
    [11, 29, "Warnings, Conflict and Exile", "Jeremiah faces plots and public opposition, warns against false security and writes to those already carried into exile.", "The letters urge life and hope in exile while rejecting easy promises of a quick return."],
    [30, 39, "A New Covenant and Jerusalem’s Fall", "Oracles promise restoration and a new covenant, but Jerusalem is besieged and captured as Jeremiah remains in the city.", "Promise and catastrophe stand together as the old order collapses."],
    [40, 52, "After the Fall and the Exile", "The people face further upheaval after Jerusalem’s fall, and the book closes with the destruction retold and a sign of royal survival.", "The ending preserves a small opening of hope amid the consequences of the city’s fall."]
  ]) },
  Lamentations: { description: "Poetic grief over Jerusalem’s destruction and a prayer for compassion and renewal.", episodes: rows([
    [1, 2, "The Ruined City Laments", "Jerusalem is pictured as a grieving woman whose isolation and devastation follow the city’s fall.", "The poetry gives public form to grief and names the suffering without softening it."],
    [3, 5, "Suffering, Memory and a Plea for Restoration", "A sufferer remembers hope in God’s steadfast love, while the community grieves, confesses and asks to be restored.", "Hope is voiced within grief, not as a denial of the devastation that remains."]
  ]) },
  Ezekiel: { description: "Visions of judgment, divine presence and restoration during the Babylonian exile.", episodes: rows([
    [1, 11, "The Glory and the Watchman", "Ezekiel sees a vision of God’s glory, is commissioned as a watchman and enacts signs of Jerusalem’s coming siege.", "The visions insist that God’s presence is not confined to Jerusalem’s temple."],
    [12, 24, "Warnings Before Jerusalem Falls", "Ezekiel challenges false assurances, speaks against corrupt shepherds and portrays the city’s coming judgment.", "The warnings address leaders and people whose choices have harmed the community."],
    [25, 32, "Oracles about the Nations", "The prophet announces judgment against neighboring peoples and Egypt amid the upheaval of empire.", "The oracles place Judah’s crisis within a wider reckoning among nations."],
    [33, 48, "A New Heart and a Restored Land", "After news of Jerusalem’s fall, Ezekiel promises new life, a restored people and a vision of a renewed temple and land.", "The vision of dry bones and a new heart depicts restoration as communal renewal from God."]
  ]) },
  Daniel: { description: "Stories of faithfulness in foreign courts and visions of kingdoms, suffering and hope.", episodes: rows([
    [1, 6, "Faithful in the Imperial Court", "Daniel and his companions navigate court life, interpret dreams and face threats while remaining faithful to God.", "The court stories portray resilient faith under rulers whose power is not ultimate."],
    [7, 9, "Visions of Kingdoms and Prayer", "Daniel sees visions of beasts and a heavenly court, then prays over the time of exile and Jerusalem’s future.", "The visions place violent empires under divine judgment and keep hope alive through prayer."],
    [10, 12, "A Final Vision and Hope Beyond Crisis", "A final vision describes conflict among kingdoms and closes with a promise of deliverance and resurrection hope.", "The ending encourages steadfastness when suffering and political upheaval seem overwhelming."]
  ]) },
  Hosea: { description: "A prophet’s enacted family story and poems of judgment, grief and enduring love.", episodes: rows([
    [1, 3, "A Troubled Marriage as a Sign", "Hosea’s family story becomes a sign of Israel’s unfaithfulness and of a renewed invitation to return.", "The metaphor is deliberately painful, holding judgment together with persistent hope."],
    [4, 14, "Charges, Consequences and an Invitation Home", "Hosea names injustice and idolatry, grieves over the people and ends by inviting Israel to return and be healed.", "The closing appeal imagines restoration as freely given care and renewed fruitfulness."]
  ]) },
  Joel: { description: "A devastating locust crisis becomes a call to return and a vision of the Spirit poured out.", episodes: rows([
    [1, 1, "The Land Devastated", "Joel describes a locust invasion that strips the land and summons elders, farmers and priests to lament.", "Public grief and worship become a communal response to disaster."],
    [2, 3, "Return, Renewal and the Day of the Lord", "The people are called to return wholeheartedly; Joel promises the Spirit poured out and imagines justice among the nations.", "Renewal is pictured as restored land, a widened prophetic community and God’s presence among the people."]
  ]) },
  Amos: { description: "A shepherd-prophet condemns exploitation and calls for justice and true worship.", episodes: rows([
    [1, 2, "Judgment Reaches Israel", "Amos announces judgment on neighboring nations and then turns the charge toward Israel’s exploitation of the poor.", "The people cannot claim special privilege while violating justice and covenant responsibilities."],
    [3, 6, "Complacency and Empty Worship Exposed", "Amos challenges elite comfort and religious confidence, insisting that worship cannot excuse oppression.", "The call for justice to flow like a stream makes social righteousness central to public faith."],
    [7, 9, "Visions, Confrontation and Restoration", "Amos sees visions of judgment, faces a priest’s opposition and closes with a promise of rebuilding and abundance.", "The final promise gives the book a horizon beyond destruction and displacement."]
  ]) },
  Obadiah: { description: "A brief oracle against Edom and a vision of justice and restoration for Zion.", episodes: rows([
    [1, 1, "Edom’s Pride and Zion’s Hope", "Obadiah condemns Edom for violence and opportunism during Jerusalem’s disaster and looks toward the day of the Lord.", "The short oracle insists that those who exploit a neighbor’s catastrophe will face accountability."]
  ]) },
  Jonah: { description: "A reluctant prophet, a foreign city and a question about the reach of compassion.", episodes: rows([
    [1, 2, "Flight, Storm and the Great Fish", "Jonah flees the mission, sailors face a storm, and Jonah prays from inside a great fish.", "The sailors’ reverence contrasts with Jonah’s attempt to escape his calling."],
    [3, 4, "Nineveh Turns and Jonah Objects", "Jonah announces judgment, Nineveh turns from violence, and Jonah complains when God shows mercy.", "The book ends by asking whether compassion should extend even to a feared enemy."]
  ]) },
  Micah: { description: "Judgment on corrupt leaders and hope for a shepherd-king and a people who practice justice.", episodes: rows([
    [1, 3, "A Case against Corrupt Power", "Micah announces judgment on Samaria and Jerusalem and condemns leaders and prophets who exploit the people.", "The prophet exposes religious authority used for personal gain and injustice."],
    [4, 5, "Peace and a Shepherd from Bethlehem", "Micah envisions nations learning peace and promises a ruler from Bethlehem who will shepherd the people.", "A future of peace is tied to humble leadership and God’s care for the remnant."],
    [6, 7, "What the Lord Requires", "A covenant lawsuit recalls God’s faithfulness and asks for justice, kindness and humility; the book closes in hope of mercy.", "Faithful life is summarized through justice, steadfast love and walking humbly with God."]
  ]) },
  Nahum: { description: "A poetic announcement of Nineveh’s fall and relief for those oppressed by empire.", episodes: rows([
    [1, 1, "The Lord’s Justice Announced", "Nahum portrays divine power and patience while announcing judgment against Nineveh.", "The poem offers comfort to those who have endured violence and oppression."],
    [2, 3, "Nineveh Falls", "Vivid battle poetry depicts Nineveh’s capture and explains the city’s ruin through its cruelty and exploitation.", "The fall of a violent empire is presented as an end to its terror over others."]
  ]) },
  Habakkuk: { description: "A prophet questions injustice and learns to wait in trust amid upheaval.", episodes: rows([
    [1, 1, "The Prophet Questions Injustice", "Habakkuk asks why violence goes unanswered and is troubled by the rise of the Babylonian power sent as an instrument of judgment.", "The dialogue allows faith to question how justice can come through a troubling political force."],
    [2, 3, "Waiting, Woe and a Song of Trust", "The prophet waits for an answer, announces woes against exploitation and ends with a prayer that trusts God in scarcity.", "Trust is expressed as steadfastness even when crops fail and the future is uncertain."]
  ]) },
  Zephaniah: { description: "Warnings of the day of the Lord and a promise of a humble, restored people.", episodes: rows([
    [1, 1, "A Day of Reckoning", "Zephaniah warns Judah of sweeping judgment and calls the complacent to account.", "The warning challenges those who assume injustice will have no consequences."],
    [2, 3, "Seek Humility; Hope for Renewal", "The prophet calls the humble to seek righteousness, addresses surrounding nations and promises a purified people who rejoice.", "The closing vision replaces fear with a community gathered and renewed in joy."]
  ]) },
  Haggai: { description: "A postexilic prophet urges the returned community to rebuild the temple and renew hope.", episodes: rows([
    [1, 1, "Put the House of the Lord in Order", "Haggai challenges the returned community to consider its priorities and begin rebuilding the temple.", "The people respond together, and the work begins with renewed commitment."],
    [2, 2, "Courage and a Future Promise", "Haggai encourages builders who remember the former temple and speaks of future shaking and a sign through Zerubbabel.", "The small beginning is placed within a larger hope for God’s presence and future purpose."]
  ]) },
  Zechariah: { description: "Visions and encouragement for rebuilding, with hope for a humble king and a renewed future.", episodes: rows([
    [1, 8, "Night Visions for a Rebuilding People", "Zechariah’s visions address a community rebuilding Jerusalem and its temple, promising cleansing, justice and peace.", "The visions encourage the community while calling it to truthful and merciful life."],
    [9, 14, "A Humble King and the Lord’s Reign", "Poems look toward a humble king, a shepherd struck down and a future in which the Lord reigns over all the earth.", "The later visions transform expectations of power and point toward a renewed, holy community."]
  ]) },
  Malachi: { description: "Covenant disputes about worship and justice, ending with a promise of a coming messenger.", episodes: rows([
    [1, 1, "The People Question God’s Love", "Malachi answers questions about divine love and challenges priests who offer careless worship.", "The dispute format makes worship accountable to the covenant relationship."],
    [2, 2, "Faithfulness in Worship and Family", "The prophet confronts unfaithful priests and broken commitments within family and community life.", "Covenant faithfulness shapes both public worship and intimate relationships."],
    [3, 4, "Justice, the Messenger and Remembering", "Malachi promises a messenger, calls the people to return and distinguishes those who honor God from those who do not.", "The book closes by joining hope for justice with a call to remember the teaching of Moses."]
  ]) },
};
