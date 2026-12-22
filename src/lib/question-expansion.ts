import type { Difficulty, Question } from "./questions";

// Each row contains the prompt, correct answer, three alternatives and passage.
// The first answer is stored as correct and is shuffled before display.
const rows: Partial<Record<Difficulty, string>> = {
easy: `
Who took Isaac up the mountain when God tested him?|Abraham|Jacob|Moses|Joseph|Genesis 22:1-3
What did Isaac carry on the way to the offering?|The wood|The fire|A sword|A water jar|Genesis 22:6
What did Jacob see reaching from earth to heaven in his dream?|A ladder|A mountain|A tower|A river|Genesis 28:10-12
What did Joseph see in his first dream about his brothers?|Their sheaves bowed to his sheaf|Their boats sank|Their tents burned|Their sheep scattered|Genesis 37:5-7
Who was Moses' older sister who watched the basket from a distance?|Miriam|Deborah|Hannah|Abigail|Exodus 2:4-8
What did the burning bush do while Moses watched?|Burned without being consumed|Turned into a river|Became a tree|Fell to the ground|Exodus 3:2-3
What fell on the Egyptians as the eighth plague?|Locusts|Frogs|Hail|Darkness|Exodus 10:3-15
What marked the Israelite doorposts at the first Passover?|Lamb's blood|Olive oil|Manna|Water|Exodus 12:7-13
What did Moses strike at Horeb to bring out water?|A rock|A tree|A tent|An altar|Exodus 17:5-6
What did the Israelites make while Moses was on the mountain?|A golden calf|A bronze lamp|A silver trumpet|A wooden boat|Exodus 32:1-4
Who succeeded Moses as leader of Israel?|Joshua|Aaron|Caleb|Eleazar|Deuteronomy 34:9
Which river did Israel cross to enter the promised land under Joshua?|The Jordan|The Nile|The Euphrates|The Tigris|Joshua 3:14-17
Who sheltered the two scouts in Jericho?|Rahab|Deborah|Ruth|Naomi|Joshua 2:1-6
What sign did Gideon ask to be wet while the ground was dry?|A wool fleece|A stone|A robe|A basket|Judges 6:36-38
What did Samson lose when his hair was cut?|His strength|His eyesight immediately|His crown|His flock|Judges 16:17-20
Who was Samuel's mother?|Hannah|Miriam|Elizabeth|Naomi|1 Samuel 1:19-20
Who anointed David while he was tending sheep?|Samuel|Nathan|Saul|Elijah|1 Samuel 16:11-13
What did David take from the brook before facing Goliath?|Five smooth stones|Seven arrows|Three coins|Two loaves|1 Samuel 17:40
What did Solomon ask God for to govern the people?|An understanding heart|A larger army|A long life|A new palace|1 Kings 3:5-12
What did Elijah hear after the fire at Horeb?|A gentle voice|A trumpet blast|A lion's roar|A crowd singing|1 Kings 19:11-13
What floated after Elisha threw a stick into the water?|An iron axe head|A silver cup|A wooden boat|A stone jar|2 Kings 6:1-7
Who rebuilt Jerusalem's walls after hearing of their ruin?|Nehemiah|Ezra|Isaiah|Daniel|Nehemiah 1:1-4; 6:15
What did Queen Esther ask the Jews to do before she approached the king?|Fast|Build an altar|Plant vineyards|Leave Persia|Esther 4:15-16
What did the king order heated seven times hotter for Daniel's friends?|The furnace|The palace oven|The altar|The city gate|Daniel 3:19
What did Jonah do after God called him to Nineveh?|Fled toward Tarshish|Went straight to Nineveh|Sailed to Cyprus|Stayed in Jerusalem|Jonah 1:1-3
What did the Samaritan use on the injured man's wounds?|Oil and wine|Milk and honey|Ash and salt|Water and flour|Luke 10:33-34
What did Peter begin to do when he saw the wind on the water?|Sink|Row the boat|Swim ashore|Throw a net|Matthew 14:28-30
What did Jesus use to wash His disciples' feet?|Water in a basin|Oil in a bowl|Wine in a cup|Dust in a jar|John 13:4-5
What kind of tree did Zacchaeus climb?|A sycamore tree|An olive tree|A fig tree|A cedar|Luke 19:4
What were the names of Simon of Cyrene's sons in Mark's account?|Alexander and Rufus|James and John|Andrew and Philip|Jude and Thomas|Mark 15:21
Who asked Pilate for Jesus' body?|Joseph of Arimathea|Simon Peter|Nicodemus alone|Jairus|Mark 15:42-46
Who saw Jesus on the road to Damascus?|Saul|Barnabas|Stephen|Apollos|Acts 9:1-6
What did Lydia sell?|Purple cloth|Olive oil|Fish|Wheat|Acts 16:14
Where were Paul and Silas singing when an earthquake struck?|In prison|In the marketplace|On a ship|At the temple|Acts 16:25-26
What trade did Paul share with Aquila and Priscilla?|Tentmaking|Fishing|Pottery|Carpentry|Acts 18:2-3
Who baptized the Ethiopian official?|Philip|Peter|Paul|James|Acts 8:26-38
What did Tabitha make for the widows?|Clothing|Oil lamps|Sandals|Scrolls|Acts 9:36-39
Which animal spoke to Balaam?|His donkey|His camel|His horse|His sheep|Numbers 22:21-30
What did Joseph store during Egypt's years of plenty?|Grain|Gold|Wine|Clothing|Genesis 41:47-49
Who interpreted Pharaoh's dreams?|Joseph|Moses|Aaron|Joshua|Genesis 41:14-32
What did the spies bring back from the valley of Eshcol?|A cluster of grapes|A bowl of manna|A pair of sandals|A basket of dates|Numbers 13:23
Who led Israel with Barak against Sisera?|Deborah|Jael|Miriam|Ruth|Judges 4:4-10
What did Boaz tell Ruth to drink from?|The water jars|A river|A winepress|A spring outside Moab|Ruth 2:8-9
Who prayed to die under a broom tree?|Elijah|Elisha|Isaiah|Samuel|1 Kings 19:4
What did Naaman wash in to be healed?|The Jordan|The Nile|The Dead Sea|The Euphrates|2 Kings 5:10-14
Who found the book of the law in the temple during Josiah's reign?|Hilkiah|Jeremiah|Huldah|Shaphan|2 Kings 22:8-10
What did Ezekiel see in a valley?|Dry bones|A burning bush|A ladder|A flock of sheep|Ezekiel 37:1-3
What did Jesus tell the blind man to wash in after applying mud?|The pool of Siloam|The Jordan|The pool of Bethesda|The Sea of Galilee|John 9:6-7
What did Martha say Mary was doing while she served?|Listening at Jesus' feet|Drawing water|Buying bread|Visiting the temple|Luke 10:38-42
What did Jesus tell the servants to fill at Cana?|Stone water jars|Fishing nets|Clay lamps|Baskets of bread|John 2:6-8
What work was Zechariah doing when the angel appeared?|Burning incense|Reading the law|Counting sheep|Drawing water|Luke 1:8-13
Who recognized the infant Jesus in the temple and blessed God?|Simeon|Gamaliel|Nicodemus|Joseph|Luke 2:25-32
What did the father give the returning prodigal to wear on his hand?|A ring|A bracelet|A glove|A scroll|Luke 15:22
Who saw a sheet of animals in a vision at Joppa?|Peter|Paul|Barnabas|Stephen|Acts 10:9-16
Who was the first named Christian martyr in Acts?|Stephen|James son of Zebedee|Philip|Timothy|Acts 7:54-60
What did Paul see on the road near Damascus?|A light from heaven|A burning bush|A pillar of cloud|A ladder|Acts 9:3-4
`,

medium: `
Why did Abraham ask Sarah to call herself his sister in Egypt?|He feared the Egyptians would kill him|He wanted to leave Egypt|Sarah asked to become a priest|Pharaoh had forbidden marriage|Genesis 12:11-13
What did Abraham's servant ask the young woman to offer besides water for him?|Water for his camels|Bread for his servants|A place for his tents|Silver for his journey|Genesis 24:12-20
What did Esau sell to Jacob for bread and lentil stew?|His birthright|His flock|His marriage rights|His father's house|Genesis 25:29-34
Why did Joseph's brothers return to Egypt with Benjamin?|Joseph required his presence|Jacob sent him to be king|Pharaoh adopted him|He had sold grain there|Genesis 42:33-38; 43:1-15
What did Judah offer to become in Benjamin's place?|Joseph's servant|A governor|A priest|A merchant|Genesis 44:30-34
What did Pharaoh's daughter arrange for Moses after finding him?|A Hebrew nurse|A royal teacher|A new basket|A trip to Midian|Exodus 2:5-10
What did Moses' hands hold when Aaron and Hur supported them?|The staff of God|The tablets|A trumpet|A bowl of manna|Exodus 17:8-13
What happened to the manna kept overnight against Moses' instruction?|It bred worms and smelled|It turned to honey|It became stone|It disappeared immediately|Exodus 16:19-20
Why was manna gathered in double quantity on the sixth day?|The seventh day was a rest day|The seventh day began harvest|Moses was leaving camp|The priests needed it all|Exodus 16:22-30
Who helped Moses hold up his hands during the battle with Amalek?|Aaron and Hur|Joshua and Caleb|Nadab and Abihu|Jethro and Hobab|Exodus 17:10-12
What did the people bring willingly for the tabernacle?|Materials and offerings|Only grain for soldiers|Captured weapons|Royal tribute|Exodus 35:20-29
What did Moses do with the golden calf after burning it?|Ground it to powder|Buried it in Egypt|Placed it in the ark|Gave it to Aaron|Exodus 32:19-20
What did the twelve stones at Gilgal commemorate?|Israel crossing the Jordan|The manna stopping|The death of Moses|The building of the altar at Sinai|Joshua 4:19-24
What did Rahab hang from her window as a sign?|A scarlet cord|A white cloth|A bronze bell|A palm branch|Joshua 2:17-21
Why did Achan confess after Joshua confronted him?|He had taken devoted goods|He had left the camp|He had hidden the ark|He had refused to march|Joshua 7:19-21
What did the Gibeonites wear to deceive Joshua?|Worn sandals and clothing|Priestly robes|Egyptian armor|Royal purple|Joshua 9:3-15
Why did the eastern tribes build an altar by the Jordan in Joshua 22?|As a witness of shared worship|For burnt offerings separate from Israel|To replace the tabernacle|To worship the river|Joshua 22:21-29
What did Gideon's men break when they blew their trumpets?|Jars covering torches|Their shields|Their swords|The altar stones|Judges 7:16-22
What riddle did Samson give at his wedding feast?|Food and sweetness from a strong animal|A tree choosing a king|A sower scattering seed|A shepherd losing a sheep|Judges 14:12-18
What did Ruth promise Naomi about her destination?|Where Naomi went she would go|She would return to Moab alone|She would travel to Egypt|She would remain in the field|Ruth 1:16-17
What did Boaz ask the workers to leave for Ruth?|Extra grain from the bundles|Their water jars|Their sandals|Their tools|Ruth 2:15-16
What did Hannah promise concerning her son if God granted her request?|To give him to the Lord for life|To make him king|To send him to Egypt|To make him a shepherd|1 Samuel 1:10-28
What did the Philistines put beside the ark when returning it?|A guilt offering of gold objects|A new stone altar|A royal crown|A jar of manna|1 Samuel 6:3-11
What did Jonathan give David when they made a covenant?|His robe and weapons|His father's throne|A field in Bethlehem|The priest's ephod|1 Samuel 18:1-4
How did David spare Saul in the cave?|He cut the edge of Saul's robe|He took Saul's crown|He closed the cave|He gave Saul a new spear|1 Samuel 24:3-7
What did Abigail bring to appease David?|Food and wine|A royal seal|A set of weapons|A flock of goats only|1 Samuel 25:18-35
What did Nathan's story about a stolen ewe lamb expose to David?|His wrongdoing against Uriah|His failure to collect taxes|His refusal to fight Saul|His census of Levi|2 Samuel 12:1-13
What did Solomon propose to reveal the true mother of the living child?|Divide the child with a sword|Ask the women to draw lots|Consult a priest|Wait until the next day|1 Kings 3:16-28
What did Elijah ask the people to pour over his altar on Carmel?|Water|Oil|Wine|Milk|1 Kings 18:32-38
What did Elisha request when Elijah offered him a gift?|A double portion of his spirit|His royal seal|A new city|His sandals|2 Kings 2:9-15
What did Gehazi secretly request from Naaman?|Silver and clothing|Horses and chariots|An altar and incense|A field and a vineyard|2 Kings 5:20-27
What did Hezekiah do with the threatening letter from Sennacherib?|Spread it before the Lord|Sent it to Babylon|Burned it immediately|Gave it to Isaiah to hide|2 Kings 19:14-20
Why did Josiah tear his clothes when the law was read?|He recognized Judah's disobedience|He had lost a battle|The temple was closed|He had lost his crown|2 Kings 22:8-13
What did Ezra read publicly at the Water Gate?|The Book of the Law of Moses|The royal chronicles|Daniel's visions|The Song of Songs alone|Nehemiah 8:1-8
What did Job's friends do before they spoke to him?|Sat with him seven days|Read a royal decree|Returned his livestock|Sent him to Jerusalem|Job 2:11-13
What did Daniel's friends request instead of the king's food?|Vegetables and water|Manna and quail|Bread and wine|Fish and oil|Daniel 1:8-16
What did Daniel tell the king the great statue's head represented?|Nebuchadnezzar and his kingdom|The kingdom of Judah|The Medes alone|The Greek kingdom|Daniel 2:31-38
Why did Daniel continue praying after the decree?|It was his regular practice|He wished to become king|The decree required it|The lions could not hurt him|Daniel 6:7-10
What did Esther ask the king and Haman to attend before revealing her request?|A banquet|A temple dedication|A military review|A public fast|Esther 5:4-8
What did Jonah resent when Nineveh turned from evil?|God's mercy toward the city|The ship reaching shore|The loss of his scroll|The king's refusal to fast|Jonah 3:10; 4:1-3
What did John the Baptist tell tax collectors to do?|Collect no more than authorized|Stop working for Rome|Give all taxes to priests|Collect only from foreigners|Luke 3:12-13
What did Jesus tell the paralytic to carry home?|His mat|A lamp|A jar|A scroll|Mark 2:1-12
What did Jesus say the seed represented in the parable of the sower?|The word of God|The Roman army|The temple treasury|The law of Caesar|Luke 8:4-15
What did Jesus tell the rich ruler to give to the poor after selling his possessions?|The proceeds|His servants|His land without selling|His family inheritance only|Mark 10:17-22
What did Jesus ask the disciples to find before feeding the five thousand?|How many loaves they had|Who owned the boat|Where the priests lived|How much tax was owed|Mark 6:35-44
What did Jesus write on the ground according to John's account of the accused woman?|The text is not specified|The Ten Commandments|The names of the accusers|A Roman law|John 8:1-11
What did Jesus tell Martha He Himself was before raising Lazarus?|The resurrection and the life|The bread of heaven|The good shepherd|The door of the sheep|John 11:21-27
What did Jesus tell Peter to do after Peter's restoration by the sea?|Feed His sheep|Build a palace|Return to tax collecting|Leave Galilee|John 21:15-19
What did the believers in Acts pray for after Peter and John were released?|Boldness to speak God's word|A new Roman governor|A journey to Egypt|An end to all travel|Acts 4:23-31
What did Ananias lay on Saul when sent to him in Damascus?|His hands|A royal robe|A scroll|A fishing net|Acts 9:10-18
Why did Peter go to Cornelius's house?|God had shown him not to call people unclean|Cornelius was his brother|Paul had sent him from Rome|Cornelius owned the synagogue|Acts 10:19-29
What did the Philippian jailer ask Paul and Silas after the earthquake?|What must I do to be saved?|Where is the governor?|Who owns this prison?|When will the ship leave?|Acts 16:25-34
What did the Bereans do when Paul taught them?|Examined the Scriptures daily|Asked him to leave immediately|Built a new temple|Sent him to Rome|Acts 17:10-12
What did the Ephesians who practiced magic do with their books?|Burned them publicly|Sold them in Athens|Sent them to Rome|Buried them in a field|Acts 19:18-20
What did Paul use in Athens as a starting point for his speech?|An altar to an unknown god|A Jewish royal decree|A letter from Caesar|A temple tax receipt|Acts 17:22-23
What did Paul say love does not keep a record of?|Wrongs|Prayers|Gifts|Promises|1 Corinthians 13:4-5
What does James compare a hearer who does not act to?|A man looking in a mirror|A farmer sowing wheat|A sailor in a storm|A shepherd counting sheep|James 1:22-25
What did Peter tell believers to cast on God?|Their anxieties|Their possessions|Their crowns|Their scrolls|1 Peter 5:6-7
`,

hard: `
In Genesis 48, which son received Jacob's right hand, and which was the firstborn?|Ephraim; Manasseh|Manasseh; Ephraim|Reuben; Levi|Levi; Judah|Genesis 48:13-20
Which pair identifies the two craftsmen and their tribes in Exodus 31?|Bezalel of Judah; Oholiab of Dan|Bezalel of Levi; Oholiab of Judah|Bezalel of Dan; Oholiab of Levi|Bezalel of Benjamin; Oholiab of Dan|Exodus 31:1-6
Which two elders prophesied in the camp despite remaining outside the tent?|Eldad and Medad|Nadab and Abihu|Dathan and Abiram|Korah and On|Numbers 11:24-29
Which pair connects Zelophehad's daughters' inheritance with the later marriage ruling?|Land inherited by daughters; marriage within their tribal family|Land inherited by priests; marriage outside Levi|Land inherited by sons; marriage within Judah|Land inherited by kings; marriage outside the tribe|Numbers 27:1-11; 36:1-12
Which two scouts urged Israel to enter the land despite the other scouts' report?|Joshua and Caleb|Caleb and Eleazar|Joshua and Phinehas|Hobab and Caleb|Numbers 13:25-33; 14:6-10
Which two events immediately frame the memorial stones in Joshua 4?|Jordan crossing; camp at Gilgal|Red Sea crossing; camp at Sinai|Jericho's fall; camp at Ai|Moses' death; camp at Shittim|Joshua 3:14-17; 4:1-9,19-24
Which two family relationships identify Ruth in the genealogy at the end of Ruth?|Wife of Boaz; mother of Obed|Wife of Mahlon; mother of Jesse|Wife of Boaz; mother of Jesse|Wife of Elimelech; mother of Obed|Ruth 4:13-22
Who did Samuel say should have obeyed God's voice rather than offering sacrifice, and which spoil was at issue?|Saul; Amalekite livestock|David; Philistine livestock|Saul; Moabite livestock|Samuel; Amalekite livestock|1 Samuel 15:13-23
Which pair links David's two opportunities to spare Saul to their locations?|Cave at En-gedi; camp near Hachilah|Cave at Adullam; camp near Gilgal|Cave at En-gedi; palace at Gibeah|Cave at Horeb; camp near Hebron|1 Samuel 24:1-7; 26:1-12
What did David take as evidence from Saul's camp in 1 Samuel 26?|Spear and water jar|Robe and crown|Sword and shield|Spear and royal seal|1 Samuel 26:7-16
Which pair identifies Abigail's first husband and the man she later married?|Nabal; David|Saul; David|Nabal; Jonathan|Ahinoam; David|1 Samuel 25:2-3,39-42
What two actions did Nathan's parable cause David to distinguish from his own sin?|Judging the rich man's theft; taking Uriah's wife|Judging a poor man's theft; counting Israel|Judging the king's tax; sparing Saul|Judging a priest's theft; taking the ark|2 Samuel 12:1-13
Which son of David rebelled, and which adviser joined him after leaving David?|Absalom; Ahithophel|Adonijah; Hushai|Absalom; Zadok|Amnon; Joab|2 Samuel 15:1-12
Which two counselors offered competing advice to Absalom about pursuing David?|Ahithophel and Hushai|Joab and Abner|Zadok and Abiathar|Nathan and Gad|2 Samuel 17:1-14
Which son did Nathan and Bathsheba seek to have crowned while Adonijah proclaimed himself king?|Solomon|Absalom|Amnon|Rehoboam|1 Kings 1:5-40
Which two kingdoms emerged under Rehoboam and Jeroboam after Solomon?|Judah under Rehoboam; Israel under Jeroboam|Israel under Rehoboam; Judah under Jeroboam|Edom under Rehoboam; Judah under Jeroboam|Judah under Rehoboam; Egypt under Jeroboam|1 Kings 12:16-24
Which two places received Jeroboam's golden calves?|Bethel and Dan|Gilgal and Shiloh|Jerusalem and Hebron|Samaria and Carmel|1 Kings 12:26-30
What did Elijah ask Obadiah to tell Ahab, and why was Obadiah afraid?|Elijah was there; he feared Elijah would disappear|Elisha was there; he feared famine|Rain had fallen; he feared Jezebel's prophets|A sacrifice was ready; he feared the crowd|1 Kings 18:7-16
Which two men parted the Jordan using Elijah's mantle before Elijah was taken up?|Elijah and Elisha|Elisha and Gehazi|Moses and Joshua|Samuel and Saul|2 Kings 2:7-14
Which two miracles in 2 Kings 4 involved a widow's oil and a Shunammite woman's child?|Oil multiplied; child restored to life|Oil dried up; child became a prophet|Oil purchased land; child became king|Oil healed leprosy; child was taken to Syria|2 Kings 4:1-37
Why did Elisha send Naaman to the Jordan, and what did Naaman initially expect?|Wash seven times; a personal healing gesture|Wash once; a royal escort|Offer oil; a priestly blessing|Bring silver; a prophetic letter|2 Kings 5:9-14
Who requested that Naaman be sent to him after Israel's king tore his clothes?|Elisha|Elijah|Gehazi|Isaiah|2 Kings 5:5-8
Which prophet advised Hezekiah after the Assyrian threats, and what sign involved the shadow?|Isaiah; it moved backward|Jeremiah; it disappeared|Micah; it moved forward ten steps|Ezekiel; it stood still all day|2 Kings 19:1-7; 20:8-11
Which priest found the law during Josiah's repairs, and which scribe read it to the king?|Hilkiah; Shaphan|Abiathar; Baruch|Zadok; Ezra|Hilkiah; Jeremiah|2 Kings 22:3-10
Which prophetess confirmed judgment after Josiah heard the law?|Huldah|Deborah|Miriam|Noadiah|2 Kings 22:11-20
Which pair identifies the Persian king and the official who accused the Jews in Esther?|Ahasuerus; Haman|Cyrus; Mordecai|Darius; Haman|Artaxerxes; Nehemiah|Esther 3:1-15
Which two actions reversed Mordecai's fortunes before Esther exposed Haman?|The king read the chronicles; Haman led Mordecai in honor|Esther read the law; Haman left Persia|The king consulted priests; Haman crowned Esther|Mordecai read a decree; Haman became governor|Esther 6:1-12
Which two requests did Nehemiah make after the king noticed his sadness?|Leave to rebuild Jerusalem; letters for safe passage and timber|A priesthood; a scroll of Isaiah|A new throne; a royal army|A vineyard; a census of Judah|Nehemiah 2:1-9
Which men opposed Nehemiah's work and mocked the wall in Nehemiah 4?|Sanballat and Tobiah|Ezra and Eliashib|Hanani and Hananiah|Haggai and Zechariah|Nehemiah 4:1-8
What two roles did Ezra and Nehemiah have at the public reading in Nehemiah 8?|Ezra read the law; Nehemiah was governor|Nehemiah read the law; Ezra was king|Ezra rebuilt the wall; Nehemiah read the law|Ezra was governor; Nehemiah was high priest|Nehemiah 8:1-9
Which two speakers bookend the first cycle of Job's speeches with Job's reply in between?|Eliphaz then Bildad|Bildad then Zophar|Zophar then Elihu|Elihu then Eliphaz|Job 4:1; 6:1; 8:1
Which friends did God tell to bring offerings and ask Job to pray for them?|Eliphaz, Bildad and Zophar|Elihu, Eliphaz and Bildad|Elihu, Zophar and Satan|Eliphaz, Elihu and Zophar|Job 42:7-9
What two things does Psalm 19 describe before turning to the psalmist's hidden faults?|The heavens' testimony and the Lord's law|The king's army and his crown|The exodus and the conquest|The temple singers and the altar|Psalm 19:1-12
In Isaiah 6, what did the seraph touch to Isaiah's lips, and where did it come from?|A live coal; the altar|A scroll; the throne|A stone; the temple wall|A branch; the altar|Isaiah 6:1-7
What two responses follow Isaiah's cleansing in the vision?|He offers to go; God commissions him to speak|He flees; God sends him to Egypt|He asks for a king; God gives him a crown|He builds an altar; God sends rain|Isaiah 6:6-10
Which two children are named as signs in Isaiah 7-8?|Shear-jashub and Maher-shalal-hash-baz|Isaac and Ishmael|Ephraim and Manasseh|Gershom and Eliezer|Isaiah 7:3; 8:1-4,18
Which prophet wore a yoke, and which prophet broke it in Jeremiah 28?|Jeremiah; Hananiah|Hananiah; Jeremiah|Ezekiel; Jeremiah|Jeremiah; Baruch|Jeremiah 27:1-12; 28:1-11
Who wrote Jeremiah's dictated words on a scroll, and who cut the scroll with a knife?|Baruch; King Jehoiakim|Jeremiah; King Josiah|Ebed-melech; King Zedekiah|Baruch; King Cyrus|Jeremiah 36:4,21-28
What two actions did Jeremiah take when buying the field at Anathoth?|Signed and sealed the deed; gave it to Baruch|Burned the deed; gave the field to the king|Bought the field; sent the deed to Egypt|Hid the silver; gave the deed to Hanamel|Jeremiah 32:6-15
Which two objects did Ezekiel join to represent reunited Israel and Judah?|Sticks for Joseph and Judah|Stones for Levi and Judah|Scrolls for Israel and Edom|Staffs for Moses and Aaron|Ezekiel 37:15-22
What did the river in Ezekiel's temple vision do as it flowed eastward?|Deepened and brought life to the sea|Dried up and flooded the city|Divided into twelve rivers|Turned to blood at the altar|Ezekiel 47:1-12
Which two kingdoms did Daniel's ram and goat represent in the interpretation?|Medo-Persia; Greece|Babylon; Egypt|Greece; Medo-Persia|Judah; Babylon|Daniel 8:3-8,20-22
What happened to the goat's great horn in Daniel 8?|It broke and four horns rose in its place|It grew two horns and became a ram|It remained until the end|It fell into the sea|Daniel 8:8,21-22
Which two elements of Daniel 7's vision are explicitly explained as rulers or kingdoms?|Four beasts and their horns|The river and the throne wheels|The clouds and the books|The fire and the garments|Daniel 7:1-8,17,23-24
Which two details did Daniel learn from Jeremiah before praying in Daniel 9?|Jerusalem's desolation; seventy years|Babylon's fall; forty years|The temple's size; twelve years|The king's dream; seven years|Daniel 9:1-4; Jeremiah 25:11-12
Which prophet was told to marry Gomer, and what name was given to their daughter?|Hosea; Lo-ruhamah|Amos; Jezreel|Hosea; Lo-ammi|Micah; Gomer|Hosea 1:2-9
Which prophet contrasted a plant's shade with God's concern for Nineveh?|Jonah|Nahum|Amos|Micah|Jonah 4:6-11
Which two things did Micah contrast with doing justice and loving mercy?|Offerings of increasing quantity; humble walking with God|A king's decree; a priest's blessing|Harvest labor; Sabbath rest|Prophetic visions; royal wisdom|Micah 6:6-8
Which prophet complained about violence and then questioned God's use of the Chaldeans?|Habakkuk|Zephaniah|Haggai|Zechariah|Habakkuk 1:2-17
Which two leaders did Haggai address alongside the returned people?|Zerubbabel and Joshua the high priest|Ezra and Nehemiah|Cyrus and Darius|Jeremiah and Baruch|Haggai 1:1-14
What two figures stood beside the lampstand in Zechariah's vision, according to the interpretation?|The two anointed ones|The two cherubim|The two kings of Israel|The two tablets|Zechariah 4:1-14
How do Matthew and Luke frame the endpoints of their genealogies?|Abraham to Jesus; Jesus back to Adam|Adam to Moses; Jesus back to Abraham|Abraham to David; Jesus back to Noah|David to Jesus; Jesus back to Moses|Matthew 1:1-17; Luke 3:23-38
Which prophet did Matthew cite concerning Rachel weeping for her children?|Jeremiah|Isaiah|Hosea|Micah|Matthew 2:16-18; Jeremiah 31:15
Which two Old Testament passages did Jesus cite when answering the first two temptations in Matthew?|Deuteronomy 8 and 6|Exodus 20 and Leviticus 19|Psalms 23 and 91|Isaiah 40 and Jeremiah 31|Matthew 4:1-7; Deuteronomy 8:3; 6:16
Which two commandments did Jesus join as the greatest in Matthew 22?|Love God; love your neighbor|Honor parents; keep the Sabbath|Do not steal; do not murder|Love your enemy; give to the poor|Matthew 22:34-40; Deuteronomy 6:5; Leviticus 19:18
What did Jesus ask about David's words in Psalm 110 in Matthew 22?|How David's son could also be his Lord|Why David fled from Saul|Why Solomon built the temple|How David became a prophet|Matthew 22:41-46; Psalm 110:1
Which two people prayed in Jesus' parable about humility in Luke 18?|A Pharisee and a tax collector|A priest and a Levite|A king and a prophet|A widow and a judge|Luke 18:9-14
Which two statements did Martha make before Lazarus was raised?|Jesus could have prevented his death; she believed in the resurrection|Lazarus was alive; Jesus should leave|The tomb was empty; angels had appeared|She had seen the Lord; Mary had fled|John 11:21-27
What two titles did Jesus use in John 11 before raising Lazarus?|Resurrection and life|Bread and door|Vine and shepherd|Light and way|John 11:25-26
Which Old Testament event did Jesus compare with His being lifted up?|Moses lifting the serpent in the wilderness|Elijah ascending in a whirlwind|Joshua crossing the Jordan|Isaac carrying wood|John 3:14-15; Numbers 21:4-9
Which two disciples feature in Peter's question about the beloved disciple in John 21?|Peter was told to feed the sheep; he asked about the beloved disciple|Thomas was told to feed the sheep; John was sent to Rome|Peter was told to build a shelter; Thomas was sent to Rome|Andrew was told to feed the sheep; James was discussed|John 21:15-23
Which pair links Judas's replacement to the method used to select him?|Matthias; casting lots after prayer|Barsabbas; a vote by the apostles|Matthias; a vision of Peter|Silas; casting lots after prayer|Acts 1:15-26
Which two Old Testament prophets does Peter cite in his Pentecost sermon?|Joel and David|Isaiah and Jeremiah|Moses and Elijah|Amos and Hosea|Acts 2:16-36; Joel 2:28-32; Psalm 16:8-11
Which two figures did Stephen discuss immediately before Moses in his defense?|Joseph and Pharaoh|Abraham and Isaac|David and Solomon|Joshua and Caleb|Acts 7:9-22
What two locations frame Philip's encounter with the Ethiopian official?|Road from Jerusalem to Gaza; water along the road|Road to Damascus; house of Judas|Joppa; house of Simon|Antioch; river near Philippi|Acts 8:26-40
Which prophet's passage did the Ethiopian read, and what did Philip explain from it?|Isaiah; the good news about Jesus|Jeremiah; the rebuilding of Jerusalem|Ezekiel; the return from exile|Daniel; the four kingdoms|Acts 8:30-35; Isaiah 53:7-8
Who laid hands on Saul in Damascus, and what happened to his sight?|Ananias; something like scales fell from his eyes|Barnabas; he saw a vision of Rome|Peter; he saw a bright light again|Silas; his eyes were anointed with oil|Acts 9:10-18
Which two visions brought Peter and Cornelius together?|A sheet of animals; an angel directing Cornelius to send for Peter|A burning bush; a dream of a ladder|A Macedonian man; a vision of a ship|A temple vision; an angel directing Paul|Acts 10:1-20
What two signs convinced Peter's companions that Gentiles had received the Spirit?|They spoke in tongues and praised God|They built an altar and fasted|They spoke Hebrew and traveled to Jerusalem|They received crowns and sang psalms|Acts 10:44-48
Which two men were sent from Antioch with the Jerusalem letter alongside Paul and Barnabas?|Judas Barsabbas and Silas|Timothy and Luke|Philip and Stephen|Peter and John|Acts 15:22-35
Which prophet did James cite at the Jerusalem council regarding Gentiles?|Amos|Isaiah|Joel|Habakkuk|Acts 15:13-18; Amos 9:11-12
Who hosted Paul in Philippi and whose house was attacked in Thessalonica?|Lydia; Jason|Priscilla; Silas|Lydia; Timothy|Damaris; Aquila|Acts 16:14-15; 17:5-9
What limitation in Apollos's knowledge did Priscilla and Aquila address?|He knew only John's baptism|He had never read Isaiah|He knew only the law of Moses|He had never heard of Jesus|Acts 18:24-26
Which two places did Paul use for teaching before and after opposition in Ephesus?|Synagogue; lecture hall of Tyrannus|Temple; marketplace of Athens|House of Lydia; prison|Areopagus; synagogue|Acts 19:8-10
Who stirred up the craftsmen in Ephesus, and what trade was threatened?|Demetrius; silver shrines of Artemis|Alexander; making tents|Sosthenes; making idols in Corinth|Demetrius; purple cloth|Acts 19:23-29
Which two people warned Paul of trouble in Jerusalem in Acts 21?|Agabus and the disciples at Tyre|Gamaliel and Cornelius|Lydia and the jailer|Felix and Festus|Acts 21:4-14
What did Agabus bind with Paul's belt, and what did he predict?|His own hands and feet; Paul would be bound|Paul's hands; the ship would sink|His own feet; Paul would become king|Paul's feet; Jerusalem would fall|Acts 21:10-11
Which two rulers heard Paul's defense after his appeal process in Caesarea?|Festus and Agrippa|Felix and Gallio|Herod and Pilate|Claudius and Nero|Acts 25:13-26:32
Which two islands feature in Paul's voyage toward Rome as storm and shipwreck locations?|Crete and Malta|Cyprus and Patmos|Sicily and Cyprus|Rhodes and Crete|Acts 27:7-44; 28:1
Which two people on Malta feature in the account of Paul's stay?|Publius and his father|Sergius Paulus and Bar-Jesus|Philip and his daughters|Aquila and Priscilla|Acts 28:1-10
In Romans 4, which came first for Abraham, being counted righteous or circumcision?|Being counted righteous|Circumcision|Both at the same moment|Neither until Sinai|Romans 4:9-12
Which two figures does Paul connect through contrasting acts in Romans 5?|Adam and Christ|Moses and Aaron|Abraham and David|Isaac and Jacob|Romans 5:12-21
What two outcomes does Paul contrast as wages and gift in Romans 6?|Death; eternal life in Christ|Poverty; earthly wealth|The law; circumcision|Suffering; political freedom|Romans 6:20-23
Which two images does Paul use in Romans 11 to describe Gentile inclusion?|Wild branches grafted into a cultivated olive tree|A new vine replacing an old fig tree|A field planted beside a vineyard|A temple built over an altar|Romans 11:17-24
Which two gifts does Paul contrast with love in his example about tongues and prophecy?|Even extraordinary gifts are empty without love|Gifts are greater than love|Love makes prophecy unnecessary in every setting|Tongues are forbidden while prophecy is permanent|1 Corinthians 13:1-3
What two practices does Paul say recall the Lord's death until He comes?|Eating the bread and drinking the cup|Fasting and giving alms|Singing and washing feet|Praying and anointing with oil|1 Corinthians 11:23-26
Which two figures does Paul compare as firstfruits and the one in whom all die?|Christ; Adam|Adam; Moses|Moses; Christ|Abraham; Adam|1 Corinthians 15:20-23
Which two covenants does Paul contrast through the imagery of letters and Spirit?|The old covenant and the new covenant|The Noahic and Abrahamic covenants|The Davidic and priestly covenants|The Sinai and land covenants only|2 Corinthians 3:4-18
What does Paul say believers become through Christ, and what did Christ become in the same verse?|God's righteousness; sin for us|Angels; a priest|Kings; a prophet|Israelites; a servant of Moses|2 Corinthians 5:21
Which two sons of Abraham does Paul use in his allegory in Galatians 4?|Ishmael and Isaac|Esau and Jacob|Ephraim and Manasseh|Cain and Abel|Galatians 4:21-31
Which two groups does Ephesians 2 describe as made one through Christ?|Jews and Gentiles|Priests and prophets|Romans and Greeks|Angels and humans|Ephesians 2:11-22
Which two aspects of Christ's humility precede His exaltation in Philippians 2?|Taking a servant's form; obedience to death|Receiving a crown; entering Jerusalem|Teaching in the temple; fasting|Calling apostles; healing the sick|Philippians 2:5-11
What two descriptions of Christ frame Colossians 1:15-20?|Image of the invisible God; head of the church|High priest of Aaron; ruler of Rome|Prophet like Moses; son of David only|King of Judah; angel of the covenant|Colossians 1:15-20
Which two examples of faith in action does James name in chapter 2?|Abraham and Rahab|Moses and David|Enoch and Elijah|Sarah and Ruth|James 2:21-25
Which two Old Testament figures appear in Hebrews 7's discussion of priesthood?|Melchizedek and Abraham|Aaron and Joshua|Moses and Elijah|David and Solomon|Hebrews 7:1-10
What two contrasts does Hebrews 9 make about Christ's entrance into the holy place?|His own blood rather than animal blood|A human sanctuary rather than heaven|Repeatedly rather than once|An earthly priest rather than Christ|Hebrews 9:11-14,24-28
Which two wilderness generations does Hebrews 3 connect through the warning about hard hearts?|Israel in the wilderness and the letter's hearers|Israel in Egypt and the Roman army|The patriarchs and the kings|The prophets and the apostles only|Hebrews 3:7-19; Psalm 95:7-11
Which two examples of faith does Hebrews 11 connect with an exodus from danger?|Moses leaving Egypt; Israel crossing the sea|David facing Goliath; Solomon building the temple|Noah planting a vineyard; Isaac digging wells|Samuel anointing Saul; Elijah fleeing Jezebel|Hebrews 11:24-29
What two tests of confession does 1 John 4 give concerning Jesus and love?|Confess Jesus Christ come in flesh; love one another|Speak in tongues; fast weekly|Keep festivals; avoid all food|Perform signs; predict kings|1 John 4:1-12
Which two churches in Revelation receive no explicit rebuke in their messages?|Smyrna and Philadelphia|Ephesus and Pergamum|Sardis and Laodicea|Thyatira and Ephesus|Revelation 2:1-3:22
Which two images identify Jesus in the message to Laodicea?|Amen and faithful and true witness|Morning star and key of David|First and last and sharp sword|Seven spirits and seven stars|Revelation 3:14
`,

expert: `
In Hebrews 7, which two features of Genesis 14 does the writer use to compare Melchizedek with Abraham?|He blessed Abraham; Abraham gave him a tenth|He circumcised Abraham; Abraham gave him land|He sent Abraham to Egypt; Abraham paid tribute|He anointed Abraham; Abraham gave him sheep|Genesis 14:18-20; Hebrews 7:1-10
Which two texts are brought together in Hebrews 7 to argue for a priesthood unlike Aaron's?|Genesis 14 and Psalm 110|Exodus 12 and Psalm 23|Numbers 21 and Isaiah 6|Deuteronomy 6 and Psalm 2|Genesis 14:18-20; Psalm 110:4; Hebrews 7:1-17
What two changes does Hebrews 7 explicitly connect when discussing a different priest?|A change of priesthood and a change of law|A change of king and a change of land|A change of temple and a change of language|A change of sacrifice and a change of nation|Hebrews 7:11-14
In Hebrews 7, what contrast supports the permanence of Jesus' priesthood?|Many priests died; Jesus lives forever|Many priests were kings; Jesus was a judge|Many priests had no ancestry; Jesus was a Levite|Many priests offered once; Jesus offers daily|Hebrews 7:23-25
Which pair distinguishes the two entrances described in Hebrews 9:7 and 9:12?|Annual entrance with another's blood; Christ's entrance with His own blood|Daily entrance with oil; Christ's entrance with water|Annual entrance with His own blood; Christ's entrance with animal blood|Monthly entrance with incense; Christ's entrance with grain|Hebrews 9:6-14
What two effects does Hebrews 9:13-14 distinguish in comparing ritual blood and Christ's offering?|Purification of flesh; cleansing of conscience|Forgiveness of kings; cleansing of land|Cleansing of conscience; purification of flesh by Christ only|Purification of priests; removal of the law|Hebrews 9:13-14
Which two texts does Hebrews 10 draw on to discuss obedience and sacrifice?|Psalm 40 and Jeremiah 31|Psalm 23 and Isaiah 6|Genesis 12 and Amos 9|Deuteronomy 6 and Joel 2|Psalm 40:6-8; Jeremiah 31:33-34; Hebrews 10:5-17
In Hebrews 10, what contrast follows the statement that priests stand daily to minister?|Christ offered one sacrifice and sat down|Christ entered the sanctuary every year|Christ offered a new sacrifice each morning|Christ appointed another priest to sit|Hebrews 10:11-14
Which two episodes does Hebrews 12 use to contrast Sinai with the believers' approach to God?|The terrifying mountain; heavenly Zion|The flood; the earthly Jerusalem wall|The burning bush; the Jordan crossing|The wilderness manna; the promised harvest|Hebrews 12:18-24; Exodus 19:16-20
What two actions are attributed to Moses and Jesus in Hebrews 3's house comparison?|Moses served in the house; Christ is Son over it|Moses built the house; Christ served outside it|Moses ruled over the house; Christ served in it|Moses inherited the house; Christ destroyed it|Hebrews 3:1-6
Which two wilderness failures does Hebrews 4 connect to the promise of entering rest?|Unbelief in the wilderness; failure to enter rest|Lack of food; failure to build the ark|Refusal to cross the sea; loss of priesthood|Worship at Sinai; failure to appoint judges|Hebrews 3:16-4:3
How does Hebrews 11 connect Abraham's offering of Isaac with the promise about his offspring?|Abraham reasoned God could raise the dead|Abraham expected Isaac to become a priest|Abraham thought the promise had been revoked|Abraham believed Ishmael would replace Isaac|Genesis 21:12; 22:1-14; Hebrews 11:17-19
Which two Old Testament statements does Paul use in Romans 4 to discuss righteousness apart from works?|Abraham believed; David spoke of forgiven sins|Moses received law; Isaiah saw the throne|Noah built the ark; Elijah prayed for rain|Joshua crossed Jordan; Samuel anointed David|Genesis 15:6; Psalm 32:1-2; Romans 4:1-8
Why does Paul emphasize the timing of Abraham's circumcision in Romans 4?|He was counted righteous before circumcision|He was circumcised before believing|He was counted righteous only after Sinai|He received circumcision after Isaac's death|Genesis 15:6; 17:10-11; Romans 4:9-12
Which two arguments about the law's timing does Galatians 3 make?|It came 430 years later; it did not annul the promise|It came before Abraham; it replaced the promise|It came at creation; it removed the promise|It came 70 years later; it fulfilled every promise|Galatians 3:15-18
In Galatians 3, what two recipients does Paul distinguish while interpreting the promise to Abraham?|Christ as the seed; those belonging to Christ as heirs|Moses as the seed; Levites as heirs|Isaac as the seed; kings alone as heirs|Abraham as the seed; angels as heirs|Genesis 12:7; Galatians 3:16,26-29
Which two women and two conditions does Paul associate in Galatians 4's allegory?|Hagar with slavery; the free woman with freedom|Sarah with slavery; Hagar with freedom|Rachel with slavery; Leah with freedom|Hagar with freedom; Keturah with slavery|Genesis 16:1-16; 21:1-12; Galatians 4:21-31
What two contrasts does Romans 5:15-19 draw between Adam and Christ?|One trespass brought condemnation; one righteous act brings justification|One trespass brought justification; one righteous act brought condemnation|Adam gave the law; Christ removed creation|Adam gave life; Christ brought death|Romans 5:12-19
Which two chapters in Romans link baptism into Christ's death with the hope of bodily resurrection?|Romans 6 and Romans 8|Romans 2 and Romans 4|Romans 9 and Romans 11|Romans 12 and Romans 14|Romans 6:3-11; 8:11,23
In Romans 8, what two things does Paul say the Spirit does for believers who do not know how to pray?|Helps their weakness; intercedes for them|Removes their weakness permanently; prays only in the temple|Gives them a king; intercedes for the law|Teaches them to pray for rulers only; removes suffering|Romans 8:26-27
Which two Old Testament prophets does Paul cite in Romans 9:25-29 about a people called and a remnant?|Hosea and Isaiah|Joel and Amos|Jeremiah and Ezekiel|Micah and Habakkuk|Hosea 2:23; Isaiah 10:22-23; Romans 9:25-29
What two groups are pictured by natural and wild branches in Romans 11?|Israelites and Gentiles|Priests and Levites|Prophets and kings|Angels and humans|Romans 11:16-24
Which two warnings accompany the grafting image in Romans 11?|Do not boast over the branches; continue in God's kindness|Do not pray for Israel; seek circumcision|Do not trust the root; plant another tree|Do not speak to Gentiles; leave the tree|Romans 11:17-22
Which two kinds of worship imagery connect Romans 12:1 with the preceding doxology?|Living sacrifice and praise to God's wisdom|Temple rebuilding and royal tribute|Incense and military victory|Fasting and the crossing of Jordan|Romans 11:33-12:2
In 1 Corinthians 10, which two wilderness experiences does Paul compare to Christian participation?|Passing through the sea and eating spiritual food|Building the calf and receiving a crown|Crossing Jordan and receiving land|Entering Canaan and rebuilding the temple|1 Corinthians 10:1-4
What two tables does Paul say believers cannot share in 1 Corinthians 10?|The Lord's table and the table of demons|The table of Jews and the table of Gentiles|The table of priests and the table of rulers|The table of the rich and the table of the poor|1 Corinthians 10:16-22
Which two abuses of the Lord's supper does Paul describe before recalling Jesus' words?|Some went hungry; others became drunk|Some spoke in tongues; others prophesied|Some brought fish; others brought bread|Some fasted; others traveled|1 Corinthians 11:17-26
How do 1 Corinthians 12 and 13 connect gifts with love?|Gifts differ within one body; gifts without love are nothing|Gifts make one body unnecessary; love is temporary|All receive the same gift; love replaces the body|Gifts are forbidden; love belongs only to apostles|1 Corinthians 12:12-27; 13:1-13
Which two stages of resurrection does Paul order in 1 Corinthians 15:23?|Christ the firstfruits; those belonging to Him at His coming|Believers first; Christ after the judgment|The dead first; Christ after the millennium|The apostles first; Christ after the nations|1 Corinthians 15:20-28
What two bodies does Paul contrast in the seed illustration in 1 Corinthians 15?|A natural body and a spiritual body|A priestly body and a royal body|A mortal body and an angel without a body|A Jewish body and a Gentile body|1 Corinthians 15:35-49
Which two passages does Paul combine in the victory cry at the end of 1 Corinthians 15?|Isaiah 25 and Hosea 13|Psalm 23 and Joel 2|Genesis 3 and Exodus 14|Daniel 7 and Amos 9|Isaiah 25:8; Hosea 13:14; 1 Corinthians 15:54-55
What two ministries does Paul contrast through the tablets and the Spirit?|The ministry of the letter and the ministry of the Spirit|The ministry of kings and the ministry of prophets|The ministry of angels and the ministry of priests|The ministry of Moses and the ministry of Aaron only|2 Corinthians 3:3-11
Which two actions of Moses does Paul compare with turning to the Lord in 2 Corinthians 3?|Moses veiled his face; the veil is removed in Christ|Moses broke the tablets; the tablets are restored in Christ|Moses fled Egypt; the veil is put on in Christ|Moses built an altar; the veil becomes the law|Exodus 34:29-35; 2 Corinthians 3:12-16
In 2 Corinthians 8, how does Paul describe Christ's generosity to encourage giving?|Though rich, He became poor for their sake|Though poor, He demanded riches from them|Though king, He refused to serve them|Though a priest, He withheld His offering|2 Corinthians 8:8-15
Which two descriptions in Ephesians 2 explain the reconciliation of Jews and Gentiles?|One new humanity; both have access to the Father|Two separate temples; each has a different Father|One nation of priests; Gentiles lack access|One earthly kingdom; Jews no longer need peace|Ephesians 2:11-18
What two building images does Ephesians 2 use for the united people of God?|A household and a holy temple|A palace and a prison|A vineyard and a fishing boat|An altar and a royal throne|Ephesians 2:19-22
What two movements structure Paul's description of Christ in Philippians 2:6-11?|Humbling to death; exaltation by God|Exaltation to death; humiliation by God|Birth in a palace; coronation in Rome|Reception of law; departure from Sinai|Philippians 2:6-11
Which two titles in Colossians 1 connect Christ to creation and the church?|Firstborn of all creation; head of the body|High priest of Levi; king of Babylon|Prophet of Nazareth; ruler of Egypt|Firstborn of Abraham; head of the temple guards|Colossians 1:15-18
How does Colossians 2 connect burial with Christ to faith?|Believers are buried with Him and raised through faith in God's power|Believers are buried with Moses and raised through circumcision|Believers are raised before burial by the law|Believers are buried with angels and raised by fasting|Colossians 2:11-13
Which two acts does Titus 3:4-7 say are not the basis and the means of salvation respectively?|Righteous works are not the basis; renewal by the Spirit is the means described|Faith is not the basis; temple sacrifice is the means|Mercy is not the basis; circumcision is the means|Grace is not the basis; obedience to kings is the means|Titus 3:4-7
Which two uses of Abraham does James 2 connect to Genesis 15:6?|His faith was counted righteous; his faith worked with his offering of Isaac|His circumcision earned righteousness; his offering removed the promise|His departure from Egypt earned righteousness; he offered Ishmael|His priesthood was counted righteous; he built the temple|Genesis 15:6; 22:1-18; James 2:21-24
Which two events does 1 Peter 3 connect through water and baptism?|Noah's rescue through water; baptism as an appeal to God|The Red Sea crossing; circumcision in Canaan|Jonah's voyage; washing in the Jordan|Elijah's drought; anointing with oil|Genesis 6:13-22; 1 Peter 3:18-22
What two descriptions of Christ's suffering appear in 1 Peter 2:21-25 alongside Isaiah 53?|He bore sins; He left an example of endurance|He sought revenge; He ruled by force|He offered incense; He received a crown in Rome|He escaped suffering; He silenced every accuser|Isaiah 53:4-12; 1 Peter 2:21-25
How does John 1's opening relate the Word to God and to creation?|The Word was with God and was God; all things came through Him|The Word was created by angels; all things came through Moses|The Word was a prophet only; creation preceded Him|The Word was with John; all things came through Abraham|John 1:1-3
Which two Old Testament episodes does Jesus explicitly invoke in John 3 and 6 respectively?|The lifted serpent; manna in the wilderness|The burning bush; Elijah's chariot|The Jordan crossing; David's bread|The golden calf; Solomon's temple|Numbers 21:4-9; Exodus 16:4-15; John 3:14-15; 6:30-35
In John 6, how does Jesus distinguish the Father's true bread from the manna eaten by the ancestors?|The ancestors ate and died; the living bread gives eternal life|The ancestors lived forever; the living bread ends at death|The ancestors ate in Jerusalem; the living bread comes from Egypt|The ancestors received fish; the living bread is a temple offering|John 6:30-35,48-51
Which two statements frame Thomas's encounter with the risen Jesus in John 20?|He asked to see the wounds; he confessed Jesus as Lord and God|He asked for a sign in heaven; he confessed Jesus as a prophet only|He asked to fish; he confessed Jesus as king of Rome|He asked to build a shelter; he confessed Jesus as Elijah|John 20:24-29
Which two psalms does Peter cite in Acts 2 when distinguishing David from the exalted Jesus?|Psalm 16 and Psalm 110|Psalm 23 and Psalm 51|Psalm 1 and Psalm 19|Psalm 95 and Psalm 121|Acts 2:25-35; Psalm 16:8-11; 110:1
What two scriptural events does Stephen mention to contrast Moses' rejection and later commission?|An Israelite rejected his intervention; God sent him from the bush|Moses was crowned in Egypt; Pharaoh sent him to Sinai|Aaron rejected the law; Joshua sent Moses to Canaan|Moses fled from Midian; God sent him to Babylon|Exodus 2:11-15; 3:1-10; Acts 7:23-35
Which two locations mark the shift in Acts 13 from synagogue preaching to the Gentile response in the same city?|Pisidian Antioch; the synagogue and subsequent gathering|Syrian Antioch; the temple and palace|Corinth; the marketplace and prison|Ephesus; the theater and harbor|Acts 13:14-48
Which prophets supply Paul's quotations about a warning and a light to the Gentiles in Acts 13?|Isaiah and Habakkuk|Joel and Amos|Jeremiah and Ezekiel|Hosea and Micah|Isaiah 49:6; Habakkuk 1:5; Acts 13:38-47
Which two questions were settled or addressed by the Jerusalem letter in Acts 15?|Circumcision for salvation; abstention from specified practices|The date of Passover; the location of the temple|The census in Rome; the appointment of a king|The priestly genealogy; the rebuilding of Samaria|Acts 15:1-29
What two claims does Paul make about God in his speech at Athens?|He made the world; He does not live in temples made by hands|He made only Israel; He requires a temple in Athens|He was born in Athens; He needs human service|He rules Rome alone; He lives in statues|Acts 17:22-25
Which two themes close Paul's speech at Athens after his argument against idols?|A coming judgment and resurrection|The building of the temple and circumcision|The exodus and the Passover calendar|The priesthood and the land allotment|Acts 17:29-32
Which two teachers instructed Apollos more accurately, and what limitation had Acts noted?|Priscilla and Aquila; he knew only John's baptism|Paul and Silas; he knew only the law|Peter and John; he knew only Roman law|Barnabas and Mark; he knew only the Psalms|Acts 18:24-28
What two stages of Paul's teaching in Ephesus does Acts 19 describe?|Three months in the synagogue; two years in Tyrannus's hall|Two years in prison; three months in the temple|One year in Lydia's house; one day in the theater|Three days at sea; two weeks in the synagogue|Acts 19:8-10
Which two things did Agabus's enacted prophecy connect using Paul's belt?|Paul's binding and delivery to Gentiles|Paul's coronation and return to Antioch|Paul's shipwreck and arrival in Rome|Paul's healing and appointment as elder|Acts 21:10-11
Which two defenses did Paul make before different audiences in Acts 22 and 26?|His conversion and commission; his hope in the resurrection|His trade in Rome; his right to build a temple|His ancestry in Levi; his appointment as high priest|His journey to Egypt; his role as king|Acts 22:1-21; 26:1-23
Which two details connect Paul's shipwreck account with God's promise on the voyage?|The ship would be lost; all aboard would survive|The ship would reach Rome intact; all would disembark at Crete|The cargo would be saved; only the soldiers would survive|The ship would return to Sidon; Paul would be released|Acts 27:21-26,39-44
Which two covenant signs appear in Genesis 17 and Exodus 31 respectively?|Circumcision; Sabbath|Rainbow; Passover blood|Sabbath; circumcision|Bread; incense|Genesis 17:9-14; Exodus 31:12-17
Which two signs does Genesis 9 distinguish from the sign of circumcision in Genesis 17?|The rainbow is for all flesh; circumcision marks Abraham's males|The rainbow marks priests; circumcision marks all flesh|The rainbow marks kings; circumcision marks only Levites|Both signs were given first at Sinai|Genesis 9:12-17; 17:9-14
Which two statements about Joseph's rule in Egypt frame his explanation to his brothers?|They intended evil; God intended it for good|They intended good; God intended evil|They intended famine; God intended exile|They intended mercy; God intended punishment|Genesis 50:15-21
Which two episodes explain Moses' intercession after the golden calf?|He appeals to God's promises; he asks for forgiveness|He asks for a king; he builds a second calf|He offers Aaron's crown; he leaves for Egypt|He asks for manna; he commands a census|Exodus 32:11-14,30-34
Which two details distinguish the Day of Atonement goats in Leviticus 16?|One is sacrificed; one is sent away alive|Both are burned outside the camp alive|One is a bull; one is a lamb|Both are sent to the king|Leviticus 16:7-10,15,20-22
Which two restrictions does Leviticus 16 place on the high priest's entry?|He enters with blood and incense; he wears linen garments|He enters with a crown; he wears royal purple|He enters without sacrifice; he wears armor|He enters daily; he wears no garments|Leviticus 16:2-14
Which two passages link the serpent's lifting with a later act of healing in Israel's history?|Numbers 21 and 2 Kings 18|Genesis 3 and Joshua 6|Exodus 17 and Numbers 20|Judges 6 and 1 Samuel 7|Numbers 21:4-9; 2 Kings 18:4
Which two actions of Hezekiah distinguish the bronze serpent's later use from its original purpose?|He broke it; people had burned incense to it|He carried it into battle; people had forgotten it|He placed it in the ark; priests had hidden it|He renamed it Moses; people had worshiped Baal|2 Kings 18:4; Numbers 21:8-9
Which two details identify the covenant renewal at Shechem in Joshua 24?|Joshua recounted God's acts; the people pledged service|Moses read the law; the people crossed the sea|Samuel anointed Saul; the people built a temple|Ezra read the law; the people rebuilt a wall|Joshua 24:1-28
Which two kings are contrasted by the response to the young counselors in 1 Kings 12?|Rehoboam and Jeroboam|David and Saul|Ahab and Jehoshaphat|Hezekiah and Ahaz|1 Kings 12:1-20
Which two actions did Elijah perform before the fire fell on Carmel?|He repaired the altar; he drenched the offering|He broke the altar; he hid the offering|He crowned Ahab; he drained the sea|He built a temple; he anointed Elisha|1 Kings 18:30-38
What two failures did Nathan's parable expose in David's treatment of Uriah?|Taking Uriah's wife and arranging his death|Refusing to anoint Uriah and taking his crown|Taking Uriah's land and exiling his wife|Refusing Uriah food and taking his sheep|2 Samuel 11:2-17; 12:1-10
Which two actions did Josiah take after hearing the law read?|He tore his clothes; he sent to inquire of the Lord|He crowned a new priest; he left Jerusalem|He burned the scroll; he arrested Shaphan|He built a palace; he sent to Babylon|2 Kings 22:8-14
Which two writings did Jeremiah tell Baruch to preserve in an earthen vessel?|The sealed deed and the open copy|The law and the royal census|The king's decree and a prophecy|The temple plans and the priestly list|Jeremiah 32:10-14
Which two actions of Nebuchadnezzar's advisers did Daniel 2 distinguish from Daniel's response?|They could not reveal the dream; Daniel prayed with his companions|They revealed the dream; Daniel denied it|They prayed for rain; Daniel built an image|They interpreted the writing; Daniel fled|Daniel 2:1-23
Which two rulers are identified in Daniel 5's account of the writing on the wall and its aftermath?|Belshazzar and Darius the Mede|Nebuchadnezzar and Cyrus|Darius and Alexander|Cyrus and Belshazzar|Daniel 5:22-31
What two symbolic acts accompany the restoration vision in Ezekiel 37?|Dry bones receive breath; two sticks become one|A river becomes blood; a scroll is burned|A king is anointed; a wall is rebuilt|A ram becomes a goat; a horn is broken|Ezekiel 37:1-14,15-28
Which two interpretations does Daniel 8 give for the ram's horns and the goat's great horn?|The kings of Media and Persia; the first king of Greece|The kings of Egypt and Judah; the king of Babylon|The kings of Rome and Greece; the king of Persia|The kings of Israel and Edom; the king of Media|Daniel 8:3-8,20-22
Which two texts help explain why Daniel prayed about Jerusalem's desolation?|Jeremiah's seventy years and Daniel's reading of them|Isaiah's sign to Ahaz and Daniel's dream of a tree|Ezekiel's river and Daniel's vision of a ram|Haggai's temple sermon and Daniel's lions' den|Jeremiah 25:11-12; Daniel 9:1-4
Which two names in Hosea 1 express judgment on Israel through the children's names?|Lo-ruhamah and Lo-ammi|Jezreel and Gomer|Ephraim and Manasseh|Shear-jashub and Immanuel|Hosea 1:6-9
Which two prophetic passages contrast sacrifices with a response to God's requirements?|Micah 6 and Hosea 6|Daniel 2 and Jonah 1|Isaiah 6 and Ezekiel 37|Amos 9 and Zechariah 4|Micah 6:6-8; Hosea 6:6
Which two questions does Habakkuk raise before the Lord's response in chapter 2?|Why violence persists; why the wicked swallow the righteous|Why the temple fell; why Moses left Egypt|Why the sea divided; why manna ceased|Why Jonah fled; why Nineveh repented|Habakkuk 1:2-4,12-17; 2:1-4
Which two leaders are represented by the anointed ones standing beside the Lord in Zechariah 4's setting?|Joshua and Zerubbabel|Ezra and Nehemiah|Moses and Aaron|David and Solomon|Zechariah 3:1-10; 4:6-14
Which two texts does Jesus cite in answering the first two temptations in Matthew?|Deuteronomy 8 and Deuteronomy 6|Exodus 20 and Leviticus 19|Psalm 91 and Isaiah 40|Genesis 3 and Jeremiah 31|Matthew 4:1-7; Deuteronomy 8:3; 6:16
Which two commandments does Jesus join when asked about the greatest commandment?|Love God with the whole heart; love your neighbor as yourself|Honor parents; keep the Sabbath|Do not steal; do not bear false witness|Give alms; pray in secret|Deuteronomy 6:5; Leviticus 19:18; Matthew 22:34-40
Which two descriptions of David's lord does Jesus use to raise a question about the Messiah?|David calls him Lord; he is also called David's son|David calls him priest; he is also called Moses' son|David calls him prophet; he is also called Aaron's son|David calls him king of Egypt; he is also called Abraham's son|Psalm 110:1; Matthew 22:41-46
Which two actions does Luke's account of the Samaritan place before the innkeeper's care?|He treated the wounds; he transported the man|He summoned the priest; he left the man by the road|He went to Jerusalem; he bought a field|He asked for a decree; he called the Levite|Luke 10:30-35
Which two passages connect the suffering servant with Philip's explanation to the Ethiopian?|Isaiah 53 and Acts 8|Jeremiah 31 and Acts 2|Daniel 7 and Acts 10|Zechariah 4 and Acts 15|Isaiah 53:7-8; Acts 8:30-35
Which two details distinguish Matthew's and Luke's genealogical endpoints beyond Jesus?|Matthew begins with Abraham; Luke reaches Adam|Matthew reaches Adam; Luke begins with Abraham|Both end with David|Both begin with Moses|Matthew 1:1-17; Luke 3:23-38
Which two signs does John 20 give for the purpose of the written account?|Jesus' signs; belief that He is the Christ and life in His name|The temple tax; loyalty to Caesar|The census; membership in Levi|The law's delivery; possession of land|John 20:30-31
Which two texts frame Paul's defense of resurrection hope before Agrippa?|The promise to the fathers and the risen Christ|The temple tax and the census|The building of the ark and the flood|The reign of Saul and the fall of Jericho|Acts 26:6-8,22-23
Which two images in Revelation 5 identify the one worthy to open the scroll?|Lion of Judah and slain Lamb|Eagle and serpent|Ram and goat|Horse and rider|Revelation 5:5-10
Which two passages describe a sanctuary not made by human hands in relation to Christ?|Hebrews 9 and Acts 7's temple argument|Leviticus 16 and Numbers 7's offerings|Genesis 12 and Exodus 14's journeys|Joshua 3 and Judges 6's signs|Acts 7:48-50; Hebrews 9:11,24
`,
};

const elderSupplement = `
In Hebrews 7:4-10, why does the writer say Levi paid a tithe through Abraham?|Levi was still in his ancestor when Melchizedek met Abraham|Levi personally gave Melchizedek a tenth|Levi received a tenth from Abraham|Levi was already a priest in Salem|Hebrews 7:4-10
In Hebrews 7:13-14, which tribe does the writer identify for Jesus, and which tribe did Moses not assign to altar service?|Judah; Judah|Levi; Judah|Judah; Levi|Benjamin; Benjamin|Hebrews 7:13-14
In Hebrews 8, which prophet's promise supplies the quotation about a new covenant?|Jeremiah|Isaiah|Ezekiel|Hosea|Jeremiah 31:31-34; Hebrews 8:6-13
How does Hebrews 8:13 describe the first covenant after the announcement of a new one?|Obsolete and aging|Renewed without change|Hidden from the priests|Transferred to the angels|Hebrews 8:13
Which pair does Hebrews 9:4 associate with the ark alongside the tablets?|The manna jar and Aaron's budding rod|The bronze serpent and Moses' staff|The incense altar and a lampstand|The ephod and the priestly crown|Hebrews 9:3-4
What distinction does Hebrews 9:15 make about Christ's death and the promised inheritance?|His death redeems transgressions under the first covenant; the called receive the eternal inheritance|His death repeats the first covenant; priests receive earthly land|His death ends the promise; kings receive the inheritance|His death establishes the law; angels receive the inheritance|Hebrews 9:15
In Hebrews 10:5-10, how does the quotation from Psalm 40 relate the prepared body to God's will?|Christ comes to do God's will; His body is offered once|The priests prepare a body; animal offerings become permanent|David offers his body; the law is abolished by his death|Angels prepare a body; Christ declines the offering|Psalm 40:6-8; Hebrews 10:5-10
What two effects does Hebrews 10:19-22 associate with approaching the holy place through Jesus?|Confidence by His blood and hearts sprinkled clean|Access by ancestry and bodies circumcised|Confidence by incense and hearts made royal|Access by fasting and hands anointed|Hebrews 10:19-22
How does Hebrews 11:8-10 distinguish Abraham's destination from his expectation?|He went to the promised land while looking for a city built by God|He went to Egypt while looking for Jerusalem|He went to Sinai while looking for a temple|He went to Salem while looking for a throne|Hebrews 11:8-10
Which distinction does Hebrews 11:35 make between women receiving their dead and other sufferers?|Some received their dead back; others refused release for a better resurrection|Some refused release; others received their dead back after torture|All received their dead back before being released|All escaped death by faith as Enoch did|Hebrews 11:32-35
In Romans 3:21-26, how does Paul relate God's righteousness to the law and prophets?|It is revealed apart from law, yet witnessed by the law and prophets|It is revealed only by law, which the prophets rejected|It is hidden from the law and prophets until judgment|It is earned by law and later confirmed by the prophets|Romans 3:21-26
In Romans 4:17-21, what two obstacles to the promise did Abraham face?|His aged body and Sarah's barren womb|His exile and Sarah's captivity|His poverty and the loss of the land|His circumcision and the law at Sinai|Romans 4:17-21
How does Romans 7:7-13 distinguish the commandment from sin?|The commandment is holy; sin used it to produce death|The commandment is sinful; sin made it holy|The commandment produced sin without deception|The commandment was evil before sin existed|Romans 7:7-13
What two groanings does Romans 8 place alongside creation's groaning?|Believers groan inwardly; the Spirit intercedes with groanings|Angels groan in heaven; kings groan on earth|The law groans; the prophets groan|The apostles groan for land; priests groan for rain|Romans 8:22-27
In Romans 9:6-13, why does Paul distinguish Isaac from Ishmael and Jacob from Esau?|To argue that God's promise is not determined by physical descent alone|To argue that all descendants have identical roles|To show that Jacob was born before Esau|To show that Isaac received the law before Abraham|Romans 9:6-13
What two passages does Romans 9:15-18 use to discuss mercy and Pharaoh?|God's words to Moses and God's words concerning Pharaoh|God's words to Abraham and Joseph|God's words to Joshua and Rahab|God's words to David and Saul|Exodus 9:16; 33:19; Romans 9:15-18
In Romans 10:6-10, what two impossible journeys does Paul say righteousness by faith does not require?|Ascending to heaven and descending into the abyss|Crossing the sea and entering Egypt|Climbing Sinai and crossing Jordan|Going to Rome and returning to Jerusalem|Deuteronomy 30:11-14; Romans 10:6-10
Which two quotations support Paul's discussion of hearing and calling in Romans 10:13-17?|Joel on calling on the Lord; Isaiah on believing the message|Amos on justice; Hosea on mercy|Jeremiah on the covenant; Ezekiel on the bones|David on the shepherd; Moses on manna|Joel 2:32; Isaiah 53:1; Romans 10:13-17
How does Romans 11:1-6 use Elijah's complaint and God's reply?|Elijah thought he was alone; God had preserved seven thousand|Elijah counted seven thousand; God said none remained|Elijah asked for rain; God sent fire|Elijah fled to Egypt; God sent him to Rome|1 Kings 19:10-18; Romans 11:1-6
Which two actions does Paul say can reverse the olive-branch situation in Romans 11?|Natural branches can be grafted back if they do not persist in unbelief|Wild branches can make themselves the root|Natural branches must become wild before returning|Wild branches can never be cut off|Romans 11:17-24
In Galatians 3:10-14, which two Old Testament texts frame the curse and the blessing in Paul's argument?|Deuteronomy 27:26 and 21:23|Genesis 1:1 and Exodus 3:14|Psalm 23:1 and Isaiah 40:31|Numbers 6:24 and Joshua 1:9|Galatians 3:10-14
In Galatians 3:23-29, how does Paul move from the law's custodial role to inheritance?|Faith in Christ brings sonship; those in Christ are Abraham's heirs|The law makes Gentiles Levites; Levites inherit Rome|Circumcision brings sonship; priests inherit the land|Faith makes the law a new covenant at Sinai|Galatians 3:23-29
Which two cries does Paul connect to adoption in Galatians 4 and Romans 8?|The Spirit cries Abba, Father; believers cry Abba, Father|The angels cry Holy; prophets cry Peace|The law cries Mercy; kings cry Justice|The Spirit cries Maranatha; believers cry Hosanna|Galatians 4:4-7; Romans 8:14-17
In Galatians 4:24-26, how does Paul contrast the two Jerusalems in his allegory?|The present Jerusalem is in slavery; the Jerusalem above is free|The present Jerusalem is free; the Jerusalem above is enslaved|Both refer only to the earthly temple|Both are described as mothers of enslaved children|Galatians 4:21-26
How does Ephesians 2:8-10 distinguish the source of salvation from the place of good works?|Salvation is God's gift through faith; believers are created for good works|Good works purchase salvation; faith follows as a reward|Salvation comes from ancestry; works replace faith|Faith earns salvation; good works are unnecessary|Ephesians 2:8-10
Which two kinds of mystery does Ephesians 3:3-6 explain in relation to the Gentiles?|The revealed mystery is that Gentiles are fellow heirs and members of the same body|The mystery is that Gentiles must become priests in Jerusalem|The mystery is that Gentiles receive a separate gospel|The mystery is that Gentiles inherit without Christ|Ephesians 3:3-6
In Philippians 3:7-11, what does Paul count as loss, and what does he seek to gain?|Former advantages; Christ and knowledge of His resurrection power|His knowledge of Christ; his ancestral privileges|His Roman citizenship; a seat in Jerusalem|His sufferings; freedom from all obedience|Philippians 3:4-11
How does Colossians 1:19-22 relate cosmic reconciliation to the readers' experience?|Peace through the cross is followed by reconciliation of formerly alienated readers|Peace through the law makes the readers earthly kings|Cosmic reconciliation excludes the readers|The readers reconcile Christ through their sacrifices|Colossians 1:19-22
Which two descriptions of the written debt appear in Colossians 2:13-15?|It stood against us; God canceled it by nailing it to the cross|It was owed to angels; God wrote it on stone|It belonged to Rome; Paul paid it in silver|It was a temple tax; Jesus collected it|Colossians 2:13-15
In 1 Thessalonians 4:13-18, which two groups does Paul distinguish in the order of the Lord's coming?|The dead in Christ rise first; living believers are caught up with them|Living believers rise first; the dead remain behind|The apostles rise first; all others wait in Jerusalem|The dead and living are separated forever|1 Thessalonians 4:13-18
In 2 Timothy 2:11-13, what two paired conditions follow dying with Christ?|Enduring leads to reigning; denying Him leads to being denied|Enduring leads to exile; denying Him leads to reigning|Suffering leads to wealth; denial leads to silence|Dying leads to denial; reigning leads to death|2 Timothy 2:11-13
What two references to Abraham and Rahab does James use to challenge a merely verbal claim to faith?|Abraham offered Isaac; Rahab received and sent away the messengers|Abraham circumcised Ishmael; Rahab built an altar|Abraham left Egypt; Rahab anointed Joshua|Abraham wrote the law; Rahab judged Israel|James 2:21-26
How does 1 Peter 1:10-12 distinguish the prophets' inquiry from the apostles' announcement?|The prophets searched concerning the time; the gospel was announced by the Spirit|The prophets knew the date; the apostles concealed it|The prophets preached to angels; the apostles searched the law|The prophets sought kings; the apostles announced a census|1 Peter 1:10-12
Which two temple stones does 1 Peter 2:6-8 connect through quotations about Christ?|The chosen cornerstone and the stone of stumbling|The tablets of law and the stones of Jordan|The altar stone and David's sling stone|The foundation of Jericho and the wall of Jerusalem|Isaiah 28:16; Psalm 118:22; Isaiah 8:14; 1 Peter 2:6-8
In 1 Peter 3:20-21, how does Peter qualify the baptism comparison?|Not removal of bodily dirt, but an appeal to God through Jesus' resurrection|Removal of bodily dirt without reference to resurrection|A repetition of Noah's building of the ark|A command to repeat the flood symbolically|1 Peter 3:20-21
Which two events does Jude 5-7 use before mentioning Sodom and Gomorrah?|Israel's rescue from Egypt and judgment on angels|The flood and the building of Babel|Abraham's call and Isaac's birth|Joshua's crossing and Jericho's fall|Jude 5-7
In Revelation 5:5-6, what does John hear announced and then see?|The Lion of Judah announced; a slain Lamb seen|A slain Lamb announced; a lion seen|A ram announced; a goat seen|A rider announced; an eagle seen|Revelation 5:5-6
What two details connect the scroll's seals to the Lamb's worthiness in Revelation 5?|No one could open it at first; the Lamb is praised for being slain|An angel opened it first; the Lamb sealed it again|John opened it; the elders praised his wisdom|The elders opened it; the Lamb read it aloud|Revelation 5:1-10
Which two sources inform the river and tree imagery in Revelation 22?|Eden's river and tree; Ezekiel's life-giving river and trees|Sinai's fire; Daniel's ram|Noah's ark; Jonah's ship|Elijah's altar; Isaiah's coal|Genesis 2:9-10; Ezekiel 47:1-12; Revelation 22:1-2
How does Revelation 21:12-14 distinguish the names on gates and foundations?|Gates bear the tribes of Israel; foundations bear the apostles|Gates bear apostles; foundations bear tribes|Gates bear angels; foundations bear kings|Gates bear prophets; foundations bear judges|Revelation 21:12-14
Which two witnesses to Jesus does John 5:36-47 distinguish from John's testimony?|The Father's works given to Jesus and the Scriptures|The temple guards and the Roman governor|The disciples' fishing and the Samaritan woman's jar|The priests' sacrifices and the census|John 5:33-47
In John 12:37-41, which two passages from Isaiah does John cite about unbelief?|Isaiah 53:1 and Isaiah 6:10|Isaiah 7:14 and Isaiah 9:6|Isaiah 40:3 and Isaiah 61:1|Isaiah 11:1 and Isaiah 35:5|John 12:37-41
How does John 19:33-37 distinguish the unbroken bones from the pierced side?|Two different Scriptures are cited for the two details|One quotation describes both as a single act|The first fulfills Isaiah; the second is not linked to Scripture|Both details are attributed to Moses' law alone|Exodus 12:46; Zechariah 12:10; John 19:33-37
Which two earlier events does Matthew's account of the flight to Egypt and the return connect to Scripture?|Hosea's call of the son from Egypt; Jeremiah's mourning for children|Isaiah's coal; Ezekiel's river|Daniel's ram; Jonah's plant|Micah's lawsuit; Habakkuk's watchtower|Matthew 2:13-18; Hosea 11:1; Jeremiah 31:15
In Matthew 12:38-42, which two outsiders or foreign examples accompany Jesus' response to the sign request?|Nineveh's repentance and the queen of the South's visit|Naaman's washing and Ruth's marriage|Cyrus's decree and Pharaoh's dream|Nebuchadnezzar's image and Darius's decree|Matthew 12:38-42
Which two Old Testament allusions frame Jesus' arrest in Luke 22:37 and 22:52-53?|Being numbered with transgressors; arrest as though against a robber|The shepherd's psalm; the rebuilding of the wall|The new covenant; the feeding of Israel|The law of Jubilee; the call of Abraham|Isaiah 53:12; Luke 22:35-53
In Acts 13:32-37, why does Paul contrast David with Jesus after citing Psalm 16?|David died and experienced decay; the one God raised did not|David rose first; Jesus remained in the tomb|David never died; Jesus was buried in Egypt|David wrote no psalms; Jesus composed Psalm 16|Psalm 16:10; Acts 13:32-37
What two experiences does Peter compare in Acts 11:15-17 when explaining Cornelius's household?|The Spirit falling on the Gentiles and on the disciples at the beginning|Paul's conversion and Philip's journey|The earthquake in Philippi and the storm at sea|Stephen's vision and Moses' vision|Acts 10:44-48; 11:15-17
How does James's quotation in Acts 15:16-18 support the council's discussion?|It links David's restored dwelling with Gentiles seeking the Lord|It requires Gentiles to rebuild Solomon's temple|It assigns Gentiles to the priestly tribe|It predicts the abolition of all nations|Amos 9:11-12; Acts 15:13-19
In Acts 17:28-29, how does Paul's quotation from poets serve his argument?|If humans are God's offspring, divinity should not be represented by crafted images|If humans are God's offspring, idols must be made of gold|The poets prove the temple must be rebuilt|The poets identify the Roman emperor as creator|Acts 17:24-29
Which two witnesses does Paul say agree with his resurrection message in Acts 26:22-23?|Moses and the prophets|The Roman governors and soldiers|The philosophers and poets|The priests and Herodians|Acts 26:19-23
What two groups does 2 Corinthians 1:3-7 connect through comfort?|Paul and his coworkers receive comfort and can comfort others|Kings receive comfort and priests distribute it|Angels receive comfort and prophets earn it|The wealthy receive comfort and the poor repay it|2 Corinthians 1:3-7
In 2 Corinthians 4:6-12, how does Paul connect creation light with weakness?|God shines in hearts; treasure is carried in earthen vessels|God shines from temples; treasure is stored in gold vessels|Creation light removes all bodily weakness|Creation light is contrasted with God's knowledge|Genesis 1:3; 2 Corinthians 4:6-12
In 2 Corinthians 3:16-18, what two changes accompany turning to the Lord?|The veil is removed; believers are transformed into His image|The law is removed; believers become Moses|The veil is added; believers see more clearly|The temple is rebuilt; believers become priests|Exodus 34:29-35; 2 Corinthians 3:16-18
How does 1 Corinthians 8:4-13 distinguish knowledge from its use?|An idol is nothing, yet exercising freedom can wound another's conscience|An idol is real, so every believer must eat its food|Knowledge makes concern for another's conscience unnecessary|Food itself determines everyone's standing before God|1 Corinthians 8:4-13
In 1 Corinthians 9:8-14, how does Paul use the law about the ox?|He applies the principle of workers sharing in their labor to gospel workers|He argues apostles should work only with animals|He says the law forbids support for teachers|He limits the command to temple animals|Deuteronomy 25:4; 1 Corinthians 9:8-14
In 1 Corinthians 15:45-49, how does Paul distinguish the first and last Adam?|The first became a living being; the last is a life-giving spirit|The first is heavenly; the last is earthly|The first gives resurrection; the last gives mortality|Both are described as the same earthly man|Genesis 2:7; 1 Corinthians 15:45-49
Which two features does Hebrews 13:11-13 compare with Jesus' suffering outside the gate?|Sacrificial bodies burned outside the camp; Jesus suffered outside the gate|Priests entered daily; Jesus entered once|Manna fell outside; Jesus fed the crowds|Moses stood outside; Aaron entered the tent|Leviticus 16:27; Hebrews 13:11-13
`;

function parseRows(difficulty: Difficulty, text: string): Question[] {
  return text.trim().split("\n").map((line, index) => {
    const [question, answer, a, b, c, reference, ...extra] = line.split("|");
    if (!question || !answer || !a || !b || !c || !reference || extra.length) throw new Error(`Invalid expansion row ${difficulty} ${index + 1}`);
    return { id: `exp-${difficulty}-${index + 1}`, difficulty, question,
      options: [answer, a, b, c] as Question["options"], reference };
  });
}

export const EXPANSION_QUESTIONS = [
  ...Object.entries(rows).flatMap(([level, text]) => parseRows(level as Difficulty, text!)),
  ...parseRows("expert", elderSupplement).map((q, i) => ({ ...q, id: `exp-elder-supplement-${i + 1}` })),
];
