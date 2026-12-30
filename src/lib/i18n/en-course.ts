import { initial } from "../learn/foundation";
import { chapters, groups, moods } from "../learn/repertoire";
import { workshops } from "../learn/units";

// Lesson text by lesson ID: title, goal, explanation, example, mistake, fix and
// the two exercise prompts. L and R are the hands, R1 is the right thumb.
type Text = [string, string, string, string, string, string, string, string];
export const lessonsEn: Record<string, Text> = {
	"01": [
		"Connect the piano",
		"See the app react to the key you just played.",
		"MIDI is data about keys being pressed and released. Turn on the Yamaha YDP-105 and connect the USB TO HOST port under the piano to your computer with a USB-B to USB-C cable. Choose Connect piano and allow access.",
		"Press a white key and let go. If you have no piano yet, touch the simulated keyboard to try the lesson.",
		"The piano sounds but the key on screen does not move.",
		"Check that the cable carries data and choose the Yamaha or ARIUS port. Try Chrome or Edge on a computer.",
		"Check the cable and power. If you are using the simulation, confirm that you have found the keyboard on screen.",
		"Press the key with the bright dot, then release it. Watch the key change color.",
	],
	"02": [
		"Sit at the right distance",
		"Find a seat position that lets both arms move freely.",
		"Sit on the front half of the bench, facing the middle of the piano. Keep both feet steady and let your arms hang naturally.",
		"Bring both hands to the keys. Your forearms are almost level with the floor and your elbows are slightly in front of your body.",
		"You have to lean forward, or your elbows are squeezed against your sides.",
		"Move the bench a little at a time and try again once your shoulders are relaxed.",
		"Plant your feet, sit in balance and try lifting both hands off the piano.",
		"Reach toward both ends of the piano. Check that you do not need to raise your shoulders or lean.",
	],
	"03": [
		"Relax the shoulders and wrists",
		"Play one key with your wrist in a natural position.",
		"Let your shoulders drop. Seen from the side, the back of your hand continues gently from your forearm. Curve your fingers as if holding a small ball.",
		"Breathe out and let your fingertip touch the key before you press. Then let go of the key and relax the hand.",
		"The wrist bends sharply, or the shoulder rises with the finger.",
		"Stop, let your arm hang down, then place your hand on the keys more lightly.",
		"Look from the side and check that the wrist is not bent up or down.",
		"Play three times very softly. Check that your shoulders stay loose and your hand stays gently curved.",
	],
	"04": [
		"Learn the finger numbers",
		"Name the finger numbers correctly in both hands.",
		"Both hands are numbered the same way, from the thumb to the little finger. L is the left hand and R is the right hand.",
		"R1 is the right thumb. L5 is the left little finger. The middle finger of each hand is number 3.",
		"Counting the left hand from left to right like the right hand.",
		"Always start from the thumb and move outward.",
		"Rest both hands on your lap. Lift R1, R3 and R5 in turn, then check with the picture.",
		"Without looking at the picture, lift L5, L2 and L1. Check: little finger, index finger, thumb.",
	],
	"05": [
		"Groups of two black keys",
		"Tell groups of two from groups of three by eye and ear.",
		"Black keys come in groups of two and three. A wide white gap separates the groups. Start with the group of two near the middle of the piano.",
		"Use the index and middle fingers of your right hand to play two neighboring black keys from left to right.",
		"Choosing the first two keys of a group of three.",
		"Count all the black keys between two wide gaps before you play.",
		"Play the two marked black keys in the middle of the piano, one after the other.",
		"Find the group of two just to the left of the one you played. Press from left to right.",
	],
	"06": [
		"Groups of three black keys",
		"Find three black keys in a row in two different places.",
		"From a group of two, look right across the wide gap. The next three black keys form one group.",
		"Play from left to right with the index, middle and ring fingers. Then try going back.",
		"Skipping the middle key when you change direction.",
		"Touch all three keys with three fingertips before you begin.",
		"Play the group of three to the right of the middle, from low to high (left to right).",
		"Find the next group of three to the left. Play from right to left.",
	],
	"07": [
		"Find middle C",
		"Find middle C yourself with the key hints turned off.",
		"C is the white key just to the left of a group of two black keys. Middle C is written C4. C is the note name and 4 is the octave.",
		"From the middle of the keyboard, find the group of two and slide to the white key just to its left.",
		"Finding a C, but in a lower or higher octave.",
		"Move to the next group of two in the direction shown, then try again.",
		"Look at the two marked black keys. Play middle C just to the left of the group.",
		"Find middle C yourself, and release the key once you are sure.",
	],
	"08": [
		"The octave",
		"Tell three neighboring C keys apart.",
		"An octave is the distance from a note to the nearest note with the same name in one direction. Counting both ends, there are eight white keys from C to C.",
		"C3 is one octave below C4. C5 is one octave above C4.",
		"Counting eight steps after the starting key.",
		"Count the first C as one. Check your position against the group of two black keys.",
		"Go from low C through middle C to high C.",
		"From middle C, go up one octave and come back.",
	],
	"09": [
		"Three right-hand fingers",
		"Play three neighboring keys with the right hand.",
		"Put R1 on C4. The next two white keys to the right are D (D4) and E (E4). Put R2 and R3 on them.",
		"Play C, D, E with fingers 1, 2, 3. Keep the hand in one place.",
		"Moving the thumb across all three keys.",
		"Let each fingertip rest on its own key beforehand.",
		"Right hand going up with 1, 2, 3.",
		"Right hand going down and back to E with 3, 2, 1, 2, 3.",
	],
	"10": [
		"Three left-hand fingers",
		"Play three notes below middle C with the left hand.",
		"Put L5 on C3, L4 on low D and L3 on low E. As you move right, the left-hand finger numbers go down.",
		"L5, L4 and L3 play C, D and E in the low range.",
		"Putting the thumb on C3 and crossing the fingers.",
		"Put the little finger back on C3. Open the hand gently to the right.",
		"Left hand going up with 5, 4, 3.",
		"Return to low C with 3, 4, 5, then repeat C.",
	],
	"11": [
		"Press and release",
		"Control both the start and the end of a sound.",
		"Pressing a key makes a sound. Without the pedal, releasing the key lets it fade. Wait for the key to come back up before pressing again.",
		"Press C4 and release it fully before pressing C4 again.",
		"Holding the old key while the next finger plays.",
		"Practice each pair slowly and watch the key return to its normal color.",
		"Play middle C three separate times.",
		"Release each key before moving between C and D.",
	],
	"12": [
		"The sustain pedal",
		"Hear the difference between holding and releasing the right pedal.",
		"The pedals are under the piano. The right pedal lets notes ring after your fingers leave the keys. Keep your right heel on the floor.",
		"Play C, press the pedal, release C, then lift your foot. Listen for the sound to stop.",
		"Keeping the pedal down so that the sounds blur together.",
		"Release the pedal completely between two tries.",
		"Play C, then try again with the pedal. The simulation has a pedal button.",
		"Play C, press the pedal before you release the key, then release the pedal.",
	],
	"13": [
		"Seven note names",
		"Name seven white keys before you play them.",
		"From C going right, say C, D, E, F, G, A, B. In solfège they are Do, Re, Mi, Fa, Sol, La, Ti. After B comes the next C.",
		"E and F sit on either side of the gap between a group of two and a group of three. B is just to the left of C.",
		"Mixing up F and E because there is no black key between them.",
		"Find a group of three. The white key just to its left is F.",
		"Say and play C, D, E, F.",
		"Move your hand to play G, A, B and high C.",
	],
	"14": [
		"The direction of a melody",
		"Recognize whether a note is higher, lower or repeated.",
		"A melody is a series of notes you can sing. On the piano, right is higher and left is lower.",
		"E, F, G goes up. G, F, E goes down. Two Gs in a row stay in place.",
		"Changing direction when two notes have the same name.",
		"Read the notes in pairs. If the name and octave are the same, release and play that key again.",
		"Go up from E, repeat G, then come back to E.",
		"Play D, E, E, D, C in the middle range by yourself.",
	],
	"15": [
		"Steps",
		"Keep the order as you move across neighboring white keys.",
		"A step goes to the next note name without skipping any. Use only white keys in this lesson.",
		"C to D and E to F are both steps, even though the black keys between them differ.",
		"Adding a black key between two note names.",
		"Keep your fingertips on the front half of the white keys.",
		"Go up three steps from middle C to F.",
		"Go from G down to D, then back up to E.",
	],
	"16": [
		"Skips",
		"Read a phrase that mixes steps with a skip.",
		"A skip passes over at least one note name. C to E passes over D. Rest your whole hand on five white keys first.",
		"Play C, E, G with R1, R3, R5. Fingers 2 and 4 only touch the keys lightly.",
		"Pressing the key between the two target notes as well.",
		"Say the name of the note you skip, then practice the skip alone, very slowly.",
		"Play two skips up, then come back.",
		"Read and play C, D, F, E, C in the middle range.",
	],
	"17": [
		"Keep a steady beat",
		"Play four evenly spaced notes with the click.",
		"The beat is a steady pulse. BPM tells you how many beats there are in a minute. 60 BPM means one second per beat. The metronome clicks to guide you.",
		"Listen to four clicks before you play. Then count one, two, three, four and press once on each click.",
		"Speeding up after the first note.",
		"Lower the BPM and count aloud with the clicks before using your hand.",
		"Press middle C on all four beats.",
		"Alternate C and D over four beats.",
	],
	"18": [
		"How long notes last",
		"Hold one note for two full beats.",
		"Duration is how long you hold a sound. In this lesson a quarter note lasts one beat and a half note lasts two. A Hold box continues the previous note without pressing again.",
		"Count one, two on the same C. Move to D on three.",
		"Pressing again on the beat you should hold.",
		"Keep your finger on the key while you go on counting evenly aloud.",
		"Hold C for two beats, then D for two beats.",
		"Two short notes, then hold E for two beats.",
	],
	"19": [
		"Silence",
		"Keep counting while you are not playing.",
		"A rest gives time to silence. When you see a Rest box, release the previous key and keep counting in your head.",
		"Play C on one, rest on two, play E on three, rest on four.",
		"Cutting the rest short and playing the next note too early.",
		"Say rest instead of a note name exactly when you hear the click.",
		"Play C and E on beats one and three.",
		"Play two notes, rest for one beat, then return to C.",
	],
	"20": [
		"Come in after the count",
		"Come in on time even when the phrase starts with a rest.",
		"A bar is a group of beats. Here each bar has four beats. A count-in is one bar of clicks that tells you the speed.",
		"Listen to all four clicks. If the first box says Rest, wait for one more click before your first note.",
		"Mistaking the fourth click for the start of the piece.",
		"Count one full round to prepare, then start again from one.",
		"After the count-in, rest on beat one, then go up three notes.",
		"Wait two beats, then play G, E.",
	],
	"21": [
		"Five-finger pattern",
		"Play five neighboring notes without moving your hand.",
		"Five fingers cover five keys from C to G. The right hand goes up with 1 to 5 and the left hand goes up with 5 to 1.",
		"Place all your fingers first and keep the hand soft. Change direction after playing G once.",
		"Playing G twice on the way back.",
		"Say the top note once, then read the remaining notes in reverse.",
		"Right hand from middle C up to G and back.",
		"Left hand from low C up to G and back.",
	],
	"22": [
		"Change hands without breaking the beat",
		"Pass a phrase between the left and right hands.",
		"Place the left hand around C3 and the right hand around C4. Each hand plays two beats. Go slowly. There is no need to cross hands.",
		"L plays low C and low E. R answers with middle C and E.",
		"Waiting for the first hand to finish before finding the next position.",
		"Put both hands in place before the count-in.",
		"L plays low C and E. R answers with middle C and E.",
		"Change hands after two beats and keep an even pulse.",
	],
	"23": [
		"The Horizon Opens",
		"Play two short phrases with a film-music color.",
		"A phrase is a group of notes that forms one idea, like a spoken sentence. In this piece the low notes open the way for an answer higher up.",
		"The first phrase goes from low C through low G to middle E and G. The next phrase settles back to middle C.",
		"Rushing to the right hand as soon as you hear the low note.",
		"Count both left-hand beats in full before each answer.",
		"Opening phrase. Left hand C, G. Right hand E, G.",
		"Returning phrase. Left hand E, G. Right hand D, C.",
	],
	"24": [
		"Your first performance",
		"Join two phrases and play eight beats with the key hints off.",
		"Keep both hands in the same place as in the last lesson. Each bar starts in the left hand and ends in the right. Read both bars before you start.",
		"L C, G · R E, G. L E, G · R D, C. Keep the speed across the join between the phrases.",
		"Stopping to think after the high G.",
		"Practice just the two notes that join the phrases, middle G to low E, then put them back together.",
		"Join the two phrases slowly, without the click.",
		"Play eight beats in one go, changing hands every two clicks. There are no key hints.",
	],
};

const shared: Record<string, string> = {
	"Tự kiểm tra rồi xác nhận khi bạn làm được cả yêu cầu.":
		"Check yourself, then confirm once you can do everything asked.",
	"Chơi và nhả đúng toàn bộ dãy ngay từ lần nhấn đầu.":
		"Play and release the whole sequence correctly on the first try.",
	"Nhấn rồi nhả đúng từng phím theo thứ tự. Có thể sửa nếu nhầm.":
		"Press and release each key in order. You may correct mistakes.",
	"Đúng mọi nốt trong khoảng sớm hoặc muộn 150 mili giây, không thừa nốt.":
		"Play every note within 150 milliseconds early or late, with no extra notes.",
	"Đúng mọi nốt trong khoảng sớm hoặc muộn 150 mili giây, không thừa nốt. Giữ nốt dài đến sát phách tiếp theo sau phần giữ.":
		"Play every note within 150 milliseconds early or late, with no extra notes. Hold long notes right up to the beat after the hold.",
	"Nhấn Đô, đạp, nhả phím rồi nhả pedal theo đúng thứ tự.":
		"Press C, press the pedal, release the key, then release the pedal, in that order.",
	"Tìm cụm hai phím đen gần giữa đàn. Phím trắng sát bên trái là C4. C3 ở nhóm hai bên trái, C5 ở nhóm hai bên phải.":
		"Find the group of two black keys near the middle of the piano. The white key just to its left is C4. C3 belongs to the next group of two on the left, C5 to the next one on the right.",
};
const headings: [readonly string[], string[]][] = [
	[
		chapters,
		[
			"Getting started",
			"Notes and beats",
			"Reading the staff",
			"Two-hand coordination",
			"Scales and chords",
			"Expression",
			"Cinematic Piano",
			"Mastering a piece",
		],
	],
	[moods, ["Calm", "Adventurous", "Majestic", "Climactic"]],
	[
		groups,
		[
			"Broken chords and evenness",
			"Repeating patterns and hand independence",
			"Singing melody and sustain",
			"Octaves and climax",
		],
	],
];

// Same order as `workshops`: topic, explanation, mistake, fix, then a title and
// an action for each of the four lessons.
type Workshop = [string, string, string, string, [string, string][]];
export const workshopsEn: Workshop[] = [
	[
		"Reading the treble clef",
		"The treble clef places G4 on the second line from the bottom. Each line or space is one step.",
		"Counting the lines from the top down.",
		"Fix your eyes on G4, then read each step up or down.",
		[
			[
				"The G4 landmark",
				"Find G on the second line, then go down a third to E.",
			],
			[
				"The E and G lines",
				"Read the two lowest lines and pass over the F space.",
			],
			[
				"The first two spaces",
				"Read F in the lowest space and A in the next one.",
			],
			[
				"Middle C on its ledger line",
				"Find the short line below the staff, then go up to D, E and G.",
			],
		],
	],
	[
		"Reading the bass clef",
		"The two dots of the bass clef surround the F3 line. Use the left hand and read from low to high.",
		"Confusing F3 with F4.",
		"Find the group of three black keys left of middle C, then step down one white key.",
		[
			["The F3 landmark", "Start on F, go up to G, then return to E."],
			[
				"The C and E spaces",
				"Read C in the second space and E in the third from the bottom.",
			],
			["The path of the bass", "Connect C, E and G, then step down to F."],
			["A at the top of the staff", "Use A on the top line as your landmark."],
		],
	],
	[
		"Counting note values",
		"In 4/4, a quarter note lasts one beat and a half note lasts two.",
		"Pressing again on a beat you should hold.",
		"Count aloud even on beats with no new note.",
		[
			["Four quarter notes", "Change key on every click."],
			["Two half notes", "Hold C for two beats, then move to G."],
			["Long first, short after", "Count one, two on E, then play F and G."],
			["End the phrase with a half note", "Hold E to the end of beat four."],
		],
	],
	[
		"Rests",
		"A quarter rest gives one beat of silence. Release the key before the rest and keep the beat inside.",
		"Shortening the bar when you meet a rest.",
		"Tap your knee lightly in place of the missing note.",
		[
			["Rest at the end", "Release E when you count four."],
			["Rest inside the phrase", "Keep beat two silent, then come in on E."],
			["Come in after beat one", "Count one in silence before playing E."],
			[
				"Change parts after a rest",
				"Play the left hand on one and the right hand on three.",
			],
		],
	],
	[
		"Accidentals",
		"A sharp raises a note by a half step and a flat lowers it. A natural brings back the plain pitch.",
		"Looking for a black key although there is none between E and F.",
		"Move one key at a time, counting the black keys too.",
		[
			["F sharp", "Place F sharp on the first black key of a group of three."],
			["B flat", "Find B flat just to the left of B."],
			[
				"Back to the natural note",
				"After the rest, play F natural and hear the difference.",
			],
			[
				"Alternating between two clefs",
				"Move your eyes between the bass and treble parts and keep all eight beats.",
			],
		],
	],
	[
		"Hands together",
		"Notes stacked vertically are pressed at the same time. L is the left hand, R is the right hand.",
		"The bass comes in late.",
		"Put both hands in place before you count.",
		[
			["Two Cs", "Hear two notes an octave apart as one sound."],
			["Keep the left-hand landmark", "Let the low C return on beat three."],
			["Parallel motion", "Move both hands the same way through four steps."],
			[
				"Two lines in contrary motion",
				"Let the left hand go up while the right hand goes down.",
			],
		],
	],
	[
		"Rhythmic independence",
		"One hand keeps the pulse while the other chooses its own entries.",
		"The left hand follows the melody.",
		"Name the hand on each beat before you play.",
		[
			["Split the phrase in pairs", "Change hands after two beats."],
			[
				"Answer on the weak beats",
				"Let the right hand answer on two and four.",
			],
			[
				"Meet, then part",
				"Come in together on beat one, then separate the two lines.",
			],
			["Rejoin at the end", "Hear both parts return to C on the last beat."],
		],
	],
	[
		"Changing position",
		"Look at the target key before leaving the old position. Move the whole hand with the forearm.",
		"Reaching with one finger.",
		"Go slowly and separate the two positions to shorten the distance.",
		[
			[
				"The left hand changes landmark",
				"Move from C up to G through E, then step up to A.",
			],
			[
				"The right hand moves to a new group",
				"Reset the hand on G before going up to A.",
			],
			["Move both positions", "Prepare F and A while you play G."],
			[
				"Return to the first position",
				"Look at the low C before the left hand goes back.",
			],
		],
	],
	[
		"Legato and staccato",
		"Legato connects the notes, staccato keeps them short. Practice without the pedal so you hear the ends of notes.",
		"Playing short by pushing down harder.",
		"Keep the same force and change only the release.",
		[
			["A connected phrase", "Change keys exactly as the next note begins."],
			["A detached phrase", "Release each note before the resting beat."],
			[
				"Legato over staccato",
				"Keep the melody connected and release the bass early.",
			],
			[
				"Change the articulation",
				"Connect the four left-hand notes, then detach the two right-hand notes.",
			],
		],
	],
	[
		"Reading vertically",
		"Before each beat, spot the lowest note, then look at the group above it.",
		"Playing the notes of a chord one after another.",
		"Shape your hand on the surface of the keys, then lower it all at once.",
		[
			["Right-hand thirds", "Hear both notes of each third."],
			[
				"Left-hand thirds",
				"Change pairs of keys without lifting the hand too high.",
			],
			["One bass note and two upper notes", "Add a bass note to the third."],
			[
				"Four balanced notes",
				"Try each hand alone before combining the four notes.",
			],
		],
	],
	[
		"Keep both hands moving",
		"Practice the join first, then add beat one of the next phrase.",
		"Stopping at the bar line.",
		"Loop beat four and beat one before playing the phrase again.",
		[
			["A two-bar pulse", "Count to four twice without adding a beat."],
			[
				"Question and answer",
				"Answer in the upper part with the same shape going down.",
			],
			[
				"Change the leading part",
				"Let the left hand take over the movement after beat five.",
			],
			[
				"Two-hand test",
				"Keep eight even beats through three position changes.",
			],
		],
	],
	[
		"The C major scale",
		"A scale puts its notes in order of pitch. C major uses the white keys.",
		"The thumb travels too far around.",
		"Bring the thumb close to F while the middle finger plays E.",
		[
			["The first half going up", "Use right-hand fingers 1, 2, 3, 1, 2."],
			[
				"Pass the thumb under",
				"Change from 3 to 1 between E and F, then turn back.",
			],
			["One octave up", "Use 1, 2, 3, 1, 2, 3, 4, 5."],
			[
				"One octave down",
				"Play F with the thumb, then place the middle finger on E.",
			],
		],
	],
	[
		"Recognizing the key",
		"The tonic is the stable resting note. Compare the note next to it before you end the phrase.",
		"Leaving out the accidental that defines the key.",
		"Read the black key ahead of time and sing the final note.",
		[
			["G major has F sharp", "Hear F sharp lead up to G."],
			[
				"F major has B flat",
				"Recognize B flat in the group of three black keys.",
			],
			["A natural minor", "Hear the minor color on the return to A."],
			["A harmonic minor", "Raise G to G sharp so it leads back to A."],
		],
	],
	[
		"How chords are built",
		"A triad has a root, a third and a fifth. Changing the third changes major to minor.",
		"Leaving out the middle note.",
		"Play the three notes separately, then stack them.",
		[
			["C major", "Compare C, E, G played one by one and together."],
			["D minor", "Use D as the root and listen to F."],
			["E minor", "Keep the three-finger shape as you change position."],
			["C minor", "Lower E by a half step and compare with C major."],
		],
	],
	[
		"Inversions",
		"Changing the lowest note of the same triad makes an inversion. The chord is still named after its root.",
		"Changing the whole triad instead of its order.",
		"Name the three notes again after each move.",
		[
			["C major, first inversion", "Put E below G and high C."],
			["F major, second inversion", "Put C below F and A."],
			["A minor, first inversion", "Keep C at the bottom and hear A on top."],
			[
				"D minor, second inversion",
				"The left hand plays low A, the right hand plays D and F above.",
			],
		],
	],
	[
		"Connecting chords",
		"Keeping the shared notes in place shortens the jump between two chords.",
		"Lifting the whole hand to change one note.",
		"Find the two shared notes before you change.",
		[
			["C major to A minor", "Keep C and E in place and move G to A."],
			["A minor to F major", "Change E to F and keep the two outer notes."],
			["F major to D minor", "Move C to D and keep F and A."],
			[
				"Leading back to C major",
				"Hear the bass G return to C under the two upper notes.",
			],
		],
	],
	[
		"Harmony and rhythm",
		"The bass sets the foundation. The upper part can play block or broken chords.",
		"Speeding up in the broken chords.",
		"Tap the beat alone, then place each note exactly on a click.",
		[
			[
				"Block and broken",
				"Keep the same pulse as you go from block to broken chords.",
			],
			[
				"Accompany after the strong beat",
				"Place the E–G pair on beats two and four.",
			],
			["A cycle of four bass notes", "Hear the foundation C, A, F, G."],
			[
				"Harmony test",
				"Prepare the next pair of notes while you play the single note.",
			],
		],
	],
	[
		"The shape of a phrase",
		"A phrase has a goal and a place to rest. Sing first to choose the note to bring out.",
		"Stressing every note equally.",
		"Sing the phrase in one breath, then copy it with your hand.",
		[
			["A soft beginning", "Come in gently on C and move toward G."],
			["A high point in the middle", "Give A the fullest sound."],
			["The end of the phrase", "Get gradually softer from A back to E."],
			[
				"Room to breathe",
				"Let the silence divide two ideas without adding a beat.",
			],
		],
	],
	[
		"Dynamics",
		"Piano means soft and forte means loud. Compare the two levels at the same speed.",
		"Using speed instead of volume.",
		"Play with the click and change only how fast the keys go down.",
		[
			["Two levels", "Repeat the phrase softer the second time."],
			["Crescendo", "Make each note a little louder up to high C."],
			["Diminuendo", "Get softer step by step but keep the last note clear."],
			[
				"Echo",
				"Make the last four beats sound farther away than the first four.",
			],
		],
	],
	[
		"Pedaling with the harmony",
		"Change the pedal after you press the new harmony. Listen for the old sound to clear.",
		"Holding the pedal down so two harmonies blur.",
		"Take the pedal away, hear each harmony alone, then add one change at a time.",
		[
			[
				"Catch the sound after the key",
				"Press the pedal after the keys and release it before the rest.",
			],
			[
				"Slow harmony changes",
				"Release and press again right after changing from C to F.",
			],
			[
				"Keep the phrase clean",
				"Change the pedal when the harmony moves from D to G.",
			],
			[
				"End a phrase with the pedal",
				"Lift the pedal on the resting beat for a clear ending.",
			],
		],
	],
	[
		"Balancing the parts",
		"Voicing spreads the volume between the parts so listeners can find the melody.",
		"The bass covers the top notes.",
		"Sing the top part, then add the left hand as softly as you can still hear it.",
		[
			["Bring out the top note", "Keep C light so you hear E F G E."],
			[
				"Hide the bass",
				"Keep the left hand light and even through four strokes.",
			],
			[
				"Bring the bass forward",
				"Make the rising line clear under the repeated G.",
			],
			["Hand over the melody", "Hear the phrase pass from right to left."],
		],
	],
	[
		"Listen and adjust",
		"Compare two runs that differ in only one way to find the cause.",
		"Changing both touch and rhythm in the same run.",
		"Choose one thing to listen for before you play.",
		[
			[
				"First and last notes",
				"Compare the clarity of the first E and the final C.",
			],
			[
				"Fix a note that sticks out",
				"Listen for whether the thumb makes C suddenly louder.",
			],
			[
				"Choose where to breathe",
				"Try two lengths for the end of the phrase before the rest.",
			],
			[
				"Expression test",
				"Build one peak on high C, end softly, then listen back.",
			],
		],
	],
	[
		"Cinematic broken chords",
		"A broken chord spreads its notes over time. Keep the line flowing through each turn.",
		"Stopping at the top of the pattern.",
		"Loop just the three notes around the turning point.",
		[
			["Three-note pattern", "Go through G and back to E without stopping."],
			[
				"Four positions",
				"Let the right hand travel upward and do not keep the fingers stretched.",
			],
			["Turn at the top", "Place the note right after high C exactly on time."],
			["Link two patterns", "Move from E to D right on beat five."],
		],
	],
	[
		"Stay even as the harmony changes",
		"Keep equal spacing while the left hand changes the bass note.",
		"Waiting for the left hand before starting the new pattern.",
		"Prepare the bass position before beat one.",
		[
			[
				"Broken chords over C",
				"Place the low C exactly at the start of each pattern.",
			],
			["Change to D", "Move both hands to D at the same time."],
			["A falling pattern", "Start on the highest note, then go down."],
			["Two directions", "Change direction as the harmony changes."],
		],
	],
	[
		"The ostinato",
		"An ostinato is a rhythm or pitch pattern that repeats under a changing melody.",
		"The pattern speeds up once your hand knows it.",
		"Hear every small beat evenly before you combine the parts.",
		[
			["Two foundation notes", "Keep C and G steady through two bars."],
			["Move the pattern", "Keep the pulse as the C–G pair moves to D–F."],
			["A pattern with a gap", "Keep beat three silent in both bars."],
			["Shift the accent", "Lightly mark beat one on G."],
		],
	],
	[
		"Melody over a repeating pattern",
		"The left hand keeps its cycle while the right hand enters in different places.",
		"Both hands rest at the same time.",
		"Read the eight left-hand notes alone and mark where the right hand joins in.",
		[
			["A sparse melody", "Add the right hand only at the start of each bar."],
			[
				"An off-beat melody",
				"Add E and F on beat two while keeping the pattern.",
			],
			["Add density", "Grow from two upper notes to four."],
			[
				"Change the foundation, keep the top",
				"Repeat the high G as the foundation moves from C to D.",
			],
		],
	],
	[
		"A singing top line",
		"Imagine a voice above the chords and let the highest notes lead.",
		"The middle notes of the chord cover the song.",
		"Play the top notes alone, then add the lower notes one by one.",
		[
			["Two layers of sound", "Follow G A B and high C with your ear."],
			["Still accompaniment", "Keep C even but bring out E G A G."],
			[
				"Moving accompaniment",
				"Hear the G and A pairs over a changing foundation.",
			],
			[
				"The peak of the melody",
				"Drive the line up to high C, then ease away.",
			],
		],
	],
	[
		"Resonance",
		"Ringing sound links the harmonies after your hands leave the keys. Keep silences deliberate.",
		"Letting the previous sound run through a rest.",
		"Listen to the fading sound alone before starting the next phrase.",
		[
			[
				"Ring for two beats",
				"Follow the natural fade through each pair of beats.",
			],
			["Ring, then cut", "Close the sound completely before playing G and C."],
			["Harmony changes color", "Change the pedal after each new bass note."],
			[
				"Space at the end of the scene",
				"Leave the whole last beat for the sound to disappear.",
			],
		],
	],
	[
		"Flexible octaves",
		"Two notes with the same name are eight steps apart. If the reach is hard, share the hands or play one note after the other. Do not force a stretch.",
		"Locking the hand as you jump.",
		"Touch the target key silently first and keep the wrist supple.",
		[
			[
				"Two Cs in turn",
				"Move the whole hand between the two places without holding the stretch.",
			],
			[
				"Octaves shared by two hands",
				"Each hand takes one note of the octave.",
			],
			["Answer an octave higher", "Repeat the C E G shape one octave up."],
			[
				"A double accent",
				"Widen the range only on the first two beats of the bar.",
			],
		],
	],
	[
		"Building a climax",
		"A climax needs a goal and room to grow. Add density before you add force.",
		"Using all your volume in the first bar.",
		"Choose the peak beat and mark your level at the start of the phrase.",
		[
			[
				"Widen the range",
				"Open step by step to high C, and change hands if you need a smaller stretch.",
			],
			[
				"From single to double",
				"Add a bass note after the three opening notes.",
			],
			[
				"Come down from the peak",
				"Ease off gradually to middle C and keep the speed.",
			],
			[
				"Film-music test",
				"Put the peak on beat seven and cut off clearly on eight.",
			],
		],
	],
	[
		"Prepared sight-reading",
		"Sight-reading is playing a score for the first time. First look at the meter, the clefs and the turning points.",
		"Stopping to fix each note.",
		"Read one beat ahead and rejoin at the next landmark.",
		[
			[
				"Scan the start of the staff",
				"Find the first and last notes before you play.",
			],
			[
				"Look one beat ahead",
				"Look at the next note while your hand plays the current one.",
			],
			["Read in groups", "Recognize pairs of thirds moving up."],
			[
				"Spot rests early",
				"Look at the rest at the start of each group before you count.",
			],
		],
	],
	[
		"Dividing a piece",
		"Divide where the harmony changes or the music breathes, not by the length of the page.",
		"Always starting again from the beginning.",
		"Place A and B around one difficult join.",
		[
			[
				"Landmarks at phrase starts",
				"Remember the bass note at the start of every two-beat group.",
			],
			["Phrase endings", "Find the two notes just before the silence."],
			[
				"Both sides of the bar line",
				"Practice A and high C alone, then put them back.",
			],
			[
				"Start from the middle",
				"Memorize C on beat five as a backup entry point.",
			],
		],
	],
	[
		"Slow practice with a goal",
		"Choose a speed at which you can hear mistakes. Go faster only after two runs pass under the same conditions.",
		"Speeding up after one lucky run.",
		"Keep the same passage and compare two runs in a row.",
		[
			["Choose a base speed", "Start at 40 BPM and count four even beats."],
			[
				"Isolate the hand that struggles",
				"Practice the bass alone and listen for the beat where it turns.",
			],
			[
				"Combine at a slow speed",
				"Practice slowly until the two notes on each downbeat align.",
			],
			[
				"Try five BPM faster",
				"After two solid runs, go up exactly one notch and compare.",
			],
		],
	],
	[
		"Memory and recovery",
		"Use bass landmarks, hand shapes and sound to remember your way.",
		"Relying only on muscle memory.",
		"Sing the first note of each section before you touch a key.",
		[
			["Remember the bass path", "Say C A F G, then play from memory."],
			["Hand-shape landmarks", "Prepare three chord shapes and the way back."],
			[
				"Return on the right beat",
				"Keep time through two empty beats, then come in on D.",
			],
			[
				"A second entry point",
				"Remember the F–A pair in the middle of the phrase so you can rejoin.",
			],
		],
	],
	[
		"Rehearse the program",
		"A rehearsal includes preparing, playing and finishing. Practice without stopping to fix.",
		"Replaying a small mistake right away.",
		"Keep going, then note the bar to fix after the run.",
		[
			[
				"Prepare before the first sound",
				"Breathe in during the empty beat with your hands ready.",
			],
			[
				"Join contrasting sections",
				"Move from a light foundation to a clear D–F pair.",
			],
			["Get through the hard spot", "Keep your eyes on the next bass note."],
			[
				"End on purpose",
				"Hold the silence after the last note and add nothing.",
			],
		],
	],
	[
		"A complete performance",
		"Play once from beginning to end, then choose exactly one thing to improve.",
		"Judging only by the number of wrong notes.",
		"Assess the rhythm, the clarity of the melody and the flow separately.",
		[
			[
				"Choose the opening speed",
				"Hear two preparatory beats in your head before you play.",
			],
			[
				"Keep the melodic line",
				"Sing the top part in your head to keep the phrase connected.",
			],
			[
				"Play without stopping",
				"Pass each bass landmark even if a note was unclear.",
			],
			[
				"Final recital",
				"Try the closing phrase, then play the whole piece with one climax.",
			],
		],
	],
];

const entries = Object.entries(shared);
for (const lesson of initial) {
	const text = lessonsEn[lesson.id];
	const { title, goal, explain, example, mistake, fix, exercises } = lesson;
	[
		title,
		goal,
		explain,
		example,
		mistake,
		fix,
		...exercises.map((e) => e.prompt),
	]
		// biome-ignore lint/suspicious/useIterableCallbackReturn: push returns a length nobody reads.
		.forEach((key, i) => entries.push([key, text[i]]));
}
for (const [source, target] of headings)
	for (const [i, key] of source.entries()) entries.push([key, target[i]]);
for (const [i, [topic, explain, mistake, fix, rows]] of workshops.entries()) {
	const text = workshopsEn[i];
	entries.push(
		[topic, text[0]],
		[`${topic}. ${explain}`, `${text[0]}. ${text[1]}`],
	);
	entries.push([mistake, text[2]], [fix, text[3]]);
	for (const [j, [title, , action]] of rows.entries())
		entries.push([title, text[4][j][0]], [action, text[4][j][1]]);
}
export const courseEn: Record<string, string> = Object.fromEntries(entries);
