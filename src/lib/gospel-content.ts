export type GospelScene = { reference: string; passage: string; insight: string };
export type GospelEpisode = {
  start: number;
  end: number;
  title: string;
  lesson: string;
  scenes: GospelScene[];
};
type GospelBook = { description: string; episodes: GospelEpisode[] };

export const gospelContent: Record<string, GospelBook> = {
  Matthew: { description: "Jesus the Messiah teaches the kingdom of heaven and sends his disciples to the nations.", episodes: [
    { start: 1, end: 4, title: "The King Arrives", lesson: "Matthew presents Jesus as the promised king whose mission begins in humility and carries the light of God’s kingdom.", scenes: [
      { reference: "Matthew 1:1–25", passage: "Jesus’ genealogy traces the story through Abraham and David; an angel tells Joseph to name the child Jesus.", insight: "The opening joins Israel’s story to the announcement that God is with his people." },
      { reference: "Matthew 2:1–23", passage: "Magi honor the child, Herod responds with violence, and Joseph leads the family to safety and then to Nazareth.", insight: "The child is welcomed by outsiders and threatened by a ruler who fears a rival." },
      { reference: "Matthew 3:1–4:25", passage: "John baptizes Jesus, Jesus faces testing in the wilderness, and he begins proclaiming the kingdom in Galilee.", insight: "Jesus’ public mission begins with baptism, tested faithfulness and a call to follow." },
    ] },
    { start: 5, end: 7, title: "The Sermon on the Mount", lesson: "Jesus describes life in God’s kingdom through mercy, wholehearted devotion and practice of his teaching.", scenes: [
      { reference: "Matthew 5:1–16", passage: "Jesus blesses the humble and merciful and calls his followers the salt of the earth and light of the world.", insight: "The blessings describe a community whose visible life points beyond itself." },
      { reference: "Matthew 5:17–6:18", passage: "Jesus teaches about anger, reconciliation, love of enemies, prayer, generosity and hidden devotion.", insight: "Righteousness reaches into motives and relationships, not only public observance." },
      { reference: "Matthew 6:19–7:29", passage: "Jesus warns against anxious or judgmental living and closes with the image of building on rock by doing his words.", insight: "The sermon asks hearers to turn teaching into a durable way of life." },
    ] },
    { start: 8, end: 20, title: "Signs, Questions and the Road to Jerusalem", lesson: "Jesus’ healings and teaching reveal his authority while disciples and crowds struggle to understand his path.", scenes: [
      { reference: "Matthew 8:1–9:38", passage: "Jesus heals people with illness and disability, calms a storm, frees the oppressed and calls Matthew.", insight: "The acts of healing and welcome embody the compassion of the kingdom." },
      { reference: "Matthew 10:1–11:30", passage: "Jesus sends the Twelve to proclaim and heal, then speaks about the cost of discipleship and the burden he invites people to bring.", insight: "Mission includes both opposition and the promise of rest in Jesus." },
      { reference: "Matthew 16:13–20:34", passage: "Peter names Jesus as Messiah. Jesus predicts suffering, teaches servant leadership and continues healing on the way to Jerusalem.", insight: "The disciples must learn that greatness in the kingdom is expressed through service." },
    ] },
    { start: 21, end: 28, title: "The Cross and the Commission", lesson: "Jesus enters Jerusalem, is crucified and is raised; the risen Jesus sends his followers to make disciples.", scenes: [
      { reference: "Matthew 21:1–25:46", passage: "Jesus enters Jerusalem, teaches in the temple and tells parables and watchfulness stories about faithfulness.", insight: "The final teaching presses leaders and disciples toward justice, readiness and care for others." },
      { reference: "Matthew 26:1–27:66", passage: "At the supper Jesus speaks of the covenant, is arrested and tried, then is crucified and buried.", insight: "The passion narrative shows Jesus meeting betrayal and violence without abandoning his mission." },
      { reference: "Matthew 28:1–20", passage: "Women discover the empty tomb and meet the risen Jesus, who commissions the disciples to teach all nations.", insight: "The story ends with a worldwide mission grounded in Jesus’ continuing presence." },
    ] },
  ] },
  Mark: { description: "Jesus the servant Messiah acts with authority and calls disciples to follow through the cross.", episodes: [
    { start: 1, end: 3, title: "Good News Begins in Galilee", lesson: "Mark moves quickly from Jesus’ baptism to his proclamation, healings and conflicts over authority.", scenes: [
      { reference: "Mark 1:1–15", passage: "John prepares the way, Jesus is baptized and tested, then announces that God’s kingdom has come near.", insight: "The opening frames the whole account as good news and a call to turn and trust." },
      { reference: "Mark 1:16–2:17", passage: "Jesus calls fishermen, teaches with authority, heals many and welcomes Levi to follow him.", insight: "Jesus’ authority is paired with invitation, healing and fellowship with outsiders." },
      { reference: "Mark 2:18–3:35", passage: "Questions about Sabbath and forgiveness intensify as Jesus heals and appoints the Twelve.", insight: "The growing conflict asks what faithful response to Jesus’ work looks like." },
    ] },
    { start: 4, end: 8, title: "Parables, Miracles and a Revealing Question", lesson: "The disciples witness Jesus’ power but are slow to grasp his identity and the kind of Messiah he is.", scenes: [
      { reference: "Mark 4:1–34", passage: "Jesus tells the parable of the sower and compares God’s kingdom to seed growing and a mustard seed.", insight: "The parables portray a kingdom whose growth may begin hidden and small." },
      { reference: "Mark 4:35–6:6", passage: "Jesus stills a storm, frees a tormented man, raises Jairus’s daughter and is rejected in his hometown.", insight: "Awe and unbelief appear side by side as people encounter Jesus’ authority." },
      { reference: "Mark 6:30–8:30", passage: "Jesus feeds crowds, walks on the sea, heals a blind man and asks the disciples who they say he is.", insight: "Peter’s confession is a turning point, though the disciples still need to understand." },
    ] },
    { start: 8, end: 13, title: "The Way of the Cross", lesson: "Jesus teaches that following the Messiah means self-giving service rather than status or power.", scenes: [
      { reference: "Mark 8:31–9:13", passage: "Jesus predicts his suffering, calls disciples to take up the cross and is transfigured before three disciples.", insight: "The glory revealed on the mountain does not erase the path of suffering." },
      { reference: "Mark 9:14–10:52", passage: "Jesus welcomes a child, teaches about service, receives children and heals blind Bartimaeus.", insight: "The way of discipleship overturns status and makes room for dependent trust." },
      { reference: "Mark 11:1–13:37", passage: "Jesus enters Jerusalem, challenges temple practices and teaches his disciples to remain watchful.", insight: "The Jerusalem teaching joins judgment on empty practice with a call to faithful endurance." },
    ] },
    { start: 14, end: 16, title: "Betrayal, Crucifixion and the Empty Tomb", lesson: "Jesus gives himself in the passion, and the first announcement of resurrection sends the disciples toward Galilee.", scenes: [
      { reference: "Mark 14:1–42", passage: "A woman anoints Jesus, he shares the Passover meal and prays in Gethsemane as his arrest approaches.", insight: "Jesus faces the coming suffering with honest anguish and willing faithfulness." },
      { reference: "Mark 14:43–15:47", passage: "Jesus is betrayed, tried and crucified; a centurion speaks at the cross and Joseph buries him.", insight: "At the moment of apparent defeat, a surprising witness recognizes who Jesus is." },
      { reference: "Mark 16:1–8", passage: "Women find the tomb open and hear that Jesus has been raised and will meet his disciples in Galilee.", insight: "The first witnesses receive both a message of hope and a task to carry it forward." },
    ] },
  ] },
  Luke: { description: "Jesus brings good news to the poor and excluded, and the risen Lord sends witnesses to all nations.", episodes: [
    { start: 1, end: 4, title: "Promises, Songs and a Mission Announced", lesson: "Luke sets Jesus’ arrival within Israel’s hopes and presents his mission as good news for the overlooked.", scenes: [
      { reference: "Luke 1:1–2:20", passage: "An angel announces the births of John and Jesus; Mary sings of God lifting the lowly, and Jesus is born in Bethlehem.", insight: "The opening songs describe God’s faithfulness as a reversal of worldly power." },
      { reference: "Luke 2:21–3:38", passage: "Jesus is presented at the temple, grows in wisdom, and is baptized as John calls people to repentance.", insight: "The genealogy places Jesus within humanity’s broad family story." },
      { reference: "Luke 4:1–44", passage: "Jesus resists testing and announces good news to the poor in Nazareth before teaching and healing in Galilee.", insight: "Jesus’ mission includes liberation and grace that can unsettle familiar expectations." },
    ] },
    { start: 5, end: 9, title: "A New Community and a New Kind of Greatness", lesson: "Jesus calls unlikely followers, welcomes those at the margins and teaches that greatness is found in service.", scenes: [
      { reference: "Luke 5:1–6:49", passage: "Jesus calls fishermen and Levi, heals and forgives, then teaches love of enemies and a life built on his words.", insight: "The new community is shaped by mercy that reaches beyond ordinary reciprocity." },
      { reference: "Luke 7:1–8:56", passage: "Jesus praises a centurion’s trust, raises a widow’s son, teaches in parables and restores people in distress.", insight: "Faith and restoration appear among people whom society might overlook." },
      { reference: "Luke 9:1–62", passage: "The Twelve are sent, Peter confesses Jesus as Messiah, and Jesus sets his face toward Jerusalem.", insight: "The journey to Jerusalem clarifies the cost and direction of discipleship." },
    ] },
    { start: 10, end: 18, title: "The Road to Jerusalem", lesson: "On the journey, Jesus teaches prayer, generosity, repentance and God’s search for the lost.", scenes: [
      { reference: "Luke 10:1–42", passage: "Jesus sends disciples, tells the story of the good Samaritan and receives Martha and Mary.", insight: "Neighbor love crosses social boundaries and attentive listening matters." },
      { reference: "Luke 11:1–15:32", passage: "Jesus teaches prayer and tells parables of a lost sheep, a lost coin and a returning son.", insight: "The parables picture God’s joy in seeking and welcoming the lost." },
      { reference: "Luke 16:1–19:27", passage: "Jesus warns about wealth, welcomes children, tells of a tax collector’s change and approaches Jerusalem.", insight: "The journey repeatedly asks how people use what they have and whom they welcome." },
    ] },
    { start: 19, end: 24, title: "Jerusalem, Resurrection and Witness", lesson: "Jesus’ death and resurrection fulfill the story of Scripture and open a mission of repentance and forgiveness.", scenes: [
      { reference: "Luke 19:28–21:38", passage: "Jesus enters Jerusalem, teaches in the temple and speaks of coming trials and the need for watchfulness.", insight: "Jesus’ public teaching confronts injustice while preparing disciples to endure." },
      { reference: "Luke 22:1–23:56", passage: "Jesus shares a final meal, prays on the Mount of Olives, is tried and crucified, then is buried.", insight: "Jesus continues to show mercy amid betrayal and execution." },
      { reference: "Luke 24:1–53", passage: "The women find the tomb empty; Jesus meets travelers on the Emmaus road and appears to the disciples.", insight: "The risen Jesus opens the Scriptures and sends witnesses to proclaim forgiveness." },
    ] },
  ] },
  John: { description: "Signs and conversations reveal Jesus as the Word of life and invite belief.", episodes: [
    { start: 1, end: 4, title: "The Word Becomes Flesh", lesson: "John introduces Jesus as the Word from God, then shows people beginning to believe through witness and signs.", scenes: [
      { reference: "John 1:1–18", passage: "The Word is with God, gives life and becomes flesh, revealing divine glory among humanity.", insight: "John’s opening places Jesus’ story within creation and God’s self-revelation." },
      { reference: "John 1:19–2:25", passage: "John the Baptist points to Jesus, disciples follow, and Jesus turns water into wine at Cana.", insight: "Witness and the first sign invite people to see who Jesus is." },
      { reference: "John 3:1–4:54", passage: "Jesus speaks with Nicodemus and a Samaritan woman, then heals an official’s son.", insight: "Conversations across boundaries show new life offered to unexpected hearers." },
    ] },
    { start: 5, end: 10, title: "Signs, Bread and the Good Shepherd", lesson: "Jesus’ signs and teaching provoke division as he offers life and describes his care for the flock.", scenes: [
      { reference: "John 5:1–47", passage: "Jesus heals a man at the pool and speaks about life, judgment and the witnesses to his mission.", insight: "The healing becomes a dispute about the source and meaning of Jesus’ authority." },
      { reference: "John 6:1–71", passage: "Jesus feeds a large crowd, walks on the sea and calls himself the bread of life.", insight: "The sign points beyond full stomachs toward life received through Jesus." },
      { reference: "John 7:1–10:42", passage: "At the festivals Jesus teaches publicly, heals a man born blind and calls himself the good shepherd.", insight: "The shepherd image presents Jesus’ care and self-giving amid growing opposition." },
    ] },
    { start: 11, end: 17, title: "Life, Love and the Farewell Discourse", lesson: "Lazarus is raised, and Jesus prepares his friends for his departure by teaching love and promising the Spirit.", scenes: [
      { reference: "John 11:1–12:50", passage: "Jesus raises Lazarus, enters Jerusalem and speaks of his coming death as an hour of glory.", insight: "The sign of life intensifies the decision to put Jesus to death." },
      { reference: "John 13:1–15:27", passage: "Jesus washes his disciples’ feet, gives a new commandment and describes himself as the true vine.", insight: "Love expressed in humble service marks the community that remains in Jesus." },
      { reference: "John 16:1–17:26", passage: "Jesus promises the Spirit and prays for his followers to be protected and united.", insight: "The farewell prayer looks beyond the immediate disciples to future believers." },
    ] },
    { start: 18, end: 21, title: "The Cross, the Empty Tomb and a New Beginning", lesson: "Jesus is crucified and raised; his appearances restore fearful disciples and send them to continue his work.", scenes: [
      { reference: "John 18:1–19:42", passage: "Jesus is arrested, questioned by Pilate and crucified; he entrusts his mother to the beloved disciple.", insight: "The crucifixion is narrated as Jesus’ completed work and a moment of revelation." },
      { reference: "John 20:1–31", passage: "Mary Magdalene finds the tomb empty, meets Jesus, and Thomas comes to believe after seeing him.", insight: "The written signs invite readers to believe and find life in Jesus’ name." },
      { reference: "John 21:1–25", passage: "Jesus appears beside the sea, provides a catch of fish, restores Peter and speaks of his future service.", insight: "The closing scene turns failure into renewed calling and witness." },
    ] },
  ] },
};
