import type { LawEpisode } from "./law-content";

type HistoryBook = { description: string; episodes: LawEpisode[] };
const rows = (data: [number, number, string, string, string][]): LawEpisode[] =>
  data.map(([start, end, title, summary, lesson]) => ({ start, end, title, summary, lesson }));

// Story arcs follow each book's narrative order and give Scripture Trails a
// playable overview with passages that can be opened in the reader.
export const historyContent: Record<string, HistoryBook> = {
  Joshua: { description: "Israel enters the land under Joshua’s leadership.", episodes: rows([
    [1, 5, "Joshua Leads Israel Across the Jordan", "Joshua sends scouts to Jericho, Israel crosses the Jordan, and the people renew covenant practices at Gilgal.", "The crossing recalls the earlier deliverance through the sea."],
    [6, 12, "Jericho and the Southern Campaign", "Jericho falls after Israel circles the city. The campaign continues through Ai and a series of southern battles.", "The narrative links Israel’s victories with covenant faithfulness and leadership."],
    [13, 24, "The Land Is Distributed", "The tribes receive inheritances, refuge cities are set apart, and Joshua calls Israel to serve the Lord.", "Joshua’s closing appeal asks the people to choose whom they will serve."]
  ]) },
  Judges: { description: "Israel’s cycles of crisis, deliverance and leadership.", episodes: rows([
    [1, 3, "A Repeated Cycle Begins", "Israel’s incomplete settlement is followed by oppression. Othniel delivers the people after they cry out.", "The book introduces a cycle of turning away, distress and deliverance."],
    [4, 8, "Deborah, Gideon and Deliverance", "Deborah and Barak defeat Sisera. Gideon is called to deliver Israel, then struggles with the meaning of victory.", "The deliverers are portrayed with both courage and human weakness."],
    [9, 21, "Jephthah, Samson and a Fractured Israel", "Jephthah and Samson rise amid conflict, while the closing stories show violence and disorder among the tribes.", "The refrain about Israel having no king frames the book’s worsening disorder."]
  ]) },
  Ruth: { description: "Loyalty, loss and restoration in the days of the judges.", episodes: rows([
    [1, 1, "Ruth Stays with Naomi", "After the deaths of their husbands, Ruth accompanies Naomi back to Bethlehem.", "Ruth’s loyalty provides companionship as Naomi returns in grief."],
    [2, 2, "Ruth Gleans in Boaz’s Field", "Ruth gathers leftover grain, and Boaz instructs his workers to protect and provide for her.", "Boaz’s generosity gives practical care to a vulnerable newcomer."],
    [3, 4, "Boaz Redeems the Family Land", "Ruth approaches Boaz, who resolves the family’s claim at the town gate and marries her.", "The closing genealogy connects the family’s restoration to David’s line."]
  ]) },
  "1 Samuel": { description: "Samuel, Saul and the rise of David.", episodes: rows([
    [1, 7, "Samuel Is Born and Called", "Hannah prays for a child, Samuel is born and dedicated, and the young Samuel receives a prophetic call.", "Samuel grows into a trusted prophet as Israel faces conflict and loss."],
    [8, 15, "Israel Asks for a King", "Israel asks for a king. Saul is anointed and wins early battles, but disobeys Samuel’s instructions.", "The story weighs the people’s demand for a king against obedience to God."],
    [16, 31, "David Rises as Saul Falls", "David is anointed, defeats Goliath and escapes Saul’s pursuit. Saul and Jonathan die in battle.", "David’s rise unfolds alongside his restraint toward Saul and the costs of royal jealousy."]
  ]) },
  "2 Samuel": { description: "David’s reign, its crises and its consequences.", episodes: rows([
    [1, 5, "David Becomes King", "David mourns Saul and Jonathan, is recognized as king, and captures Jerusalem.", "The tribes unite under David, who establishes Jerusalem as the royal city."],
    [6, 10, "The Ark and the Royal Promise", "David brings the ark to Jerusalem. Nathan delivers a promise about David’s house, and battles secure the kingdom.", "The promise to David becomes central to the book’s account of kingship."],
    [11, 24, "David’s Sin and a Troubled House", "David takes Bathsheba and arranges Uriah’s death. Family conflict and revolt follow, before the account closes with a census.", "The king’s actions bring consequences into his household and kingdom."]
  ]) },
  "1 Kings": { description: "Solomon’s reign, the divided kingdom and Elijah’s ministry.", episodes: rows([
    [1, 11, "Solomon Builds the Temple", "Solomon succeeds David, asks for wisdom, builds the temple and later turns toward other gods.", "The account places the temple’s dedication beside warnings about divided loyalty."],
    [12, 16, "The Kingdom Divides", "The northern tribes reject Rehoboam. Jeroboam establishes rival worship, and a succession of kings follows.", "The divided kingdom is marked by political instability and contested worship."],
    [17, 22, "Elijah Confronts Ahab", "Elijah announces drought, is sustained in hiding, confronts the prophets of Baal and later challenges Ahab’s injustice.", "Elijah’s ministry calls Israel back to exclusive worship and justice."]
  ]) },
  "2 Kings": { description: "Elijah and Elisha, the divided kingdoms and the exiles.", episodes: rows([
    [1, 8, "Elijah’s Departure and Elisha’s Signs", "Elijah is taken up, and Elisha continues his ministry with signs of healing, provision and warning.", "The prophetic work continues through a transition in leadership."],
    [9, 17, "Jehu’s Coup and Samaria’s Fall", "Jehu overthrows Ahab’s house. Assyria later captures Samaria and carries the northern kingdom into exile.", "The account connects the kingdom’s fall with persistent injustice and idolatry."],
    [18, 25, "Jerusalem Falls to Babylon", "Hezekiah resists Assyria, Josiah renews covenant practices, and Babylon eventually captures Jerusalem.", "The book closes with exile while preserving a small sign of hope for David’s line."]
  ]) },
  "1 Chronicles": { description: "Israel’s family lines and David’s preparation for the temple.", episodes: rows([
    [1, 9, "From Adam to the Returned Families", "Genealogies trace Israel’s families and conclude with communities resettled in Jerusalem.", "The family records connect the community’s present with its remembered past."],
    [10, 21, "David Establishes His Reign", "After Saul’s death, David becomes king, brings the ark to Jerusalem and receives a promise about his house.", "The account emphasizes David’s role in worship and the united kingdom."],
    [22, 29, "Preparing for the Temple", "David gathers materials, organizes Levites and leaders, and charges Solomon to build the temple.", "David’s final preparations place worship at the center of the next reign."]
  ]) },
  "2 Chronicles": { description: "Solomon’s temple and the kings of Judah through exile.", episodes: rows([
    [1, 9, "Solomon Builds and Dedicates the Temple", "Solomon asks for wisdom, builds the temple and dedicates it as the center of worship.", "The dedication prayer connects the temple with prayer, repentance and restoration."],
    [10, 28, "Judah’s Kings and Calls to Return", "After the kingdom divides, Judah’s kings lead periods of reform and decline amid conflict with neighboring powers.", "The narratives repeatedly connect seeking God with renewal and strength."],
    [29, 36, "Reform, Exile and a Return Decree", "Hezekiah and Josiah lead reforms, but Jerusalem falls to Babylon. Cyrus later permits the exiles to return.", "The closing decree opens the way from exile toward rebuilding."]
  ]) },
  Ezra: { description: "The return from exile and rebuilding of the temple.", episodes: rows([
    [1, 6, "The Exiles Rebuild the Temple", "Cyrus permits the return. The people rebuild the altar and temple despite opposition, and dedicate the completed house.", "The temple’s completion renews communal worship after exile."],
    [7, 8, "Ezra Travels to Jerusalem", "Ezra receives authority from the Persian king and leads another group of exiles to Jerusalem.", "Ezra is presented as a teacher devoted to studying and teaching the law."],
    [9, 10, "Ezra Leads a Community Response", "Ezra grieves over intermarriage among returned families and leads a public response to the crisis.", "The ending records a difficult communal decision about covenant identity."]
  ]) },
  Nehemiah: { description: "Jerusalem’s walls are rebuilt and the community renews its covenant.", episodes: rows([
    [1, 7, "Nehemiah Rebuilds Jerusalem’s Walls", "Nehemiah returns with royal permission and organizes the rebuilding of Jerusalem’s walls despite opposition.", "Shared work and determined leadership restore the city’s defenses."],
    [8, 10, "The Law Is Read Publicly", "Ezra reads the law to the gathered people. The community celebrates, confesses and makes a covenant commitment.", "Hearing and understanding the law leads the people into renewed practice."],
    [11, 13, "Jerusalem Is Resettled", "Families settle in Jerusalem, the wall is dedicated, and Nehemiah addresses abuses in the community.", "The reforms seek to align community life with the commitments already made."]
  ]) },
  Esther: { description: "Esther and Mordecai act to protect their people in Persia.", episodes: rows([
    [1, 2, "Esther Becomes Queen", "Esther enters the royal court, becomes queen and keeps her Jewish identity private at Mordecai’s advice.", "Mordecai’s discovery of a plot is recorded for a later turning point."],
    [3, 7, "Esther Risks Approaching the King", "Haman plots against the Jews. Esther risks approaching the king and reveals Haman’s scheme at a banquet.", "Courage and careful timing help expose the threat to the community."],
    [8, 10, "The Jews Are Delivered", "A new decree allows the Jews to defend themselves. The people survive, and Purim is established as a celebration.", "The festival preserves the memory of deliverance from the planned attack."]
  ]) },
  Acts: { description: "The early church’s witness from Jerusalem to Rome.", episodes: rows([
    [1, 7, "Witness Begins in Jerusalem", "Jesus’ followers receive the Spirit at Pentecost, share the message in Jerusalem and face opposition.", "The community’s witness grows through teaching, shared life and public testimony."],
    [8, 15, "The Message Reaches Samaria and Gentiles", "Philip preaches in Samaria, Saul becomes a follower of Jesus, and Peter’s encounter with Cornelius widens the mission.", "The leaders recognize that Gentiles are welcomed without first becoming Jews."],
    [16, 28, "Paul’s Journeys and Arrival in Rome", "Paul travels through the eastern Mediterranean, is arrested in Jerusalem and appeals to Caesar before reaching Rome.", "The book ends with the message being proclaimed in Rome despite Paul’s confinement."]
  ]) },
};
