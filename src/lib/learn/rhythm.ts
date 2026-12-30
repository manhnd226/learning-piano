import type { Exercise, Lesson } from "./foundation";
import { compose, meter } from "./meter";
import { chapterOf } from "./repertoire";

export const rhythmStart = 169;
type Phrase = [prompt: string, music: string, fingers: string];
type Tune = [id: string, title: string, a: number, b: number, bpm: number];
type Row = {
	title: string;
	goal: string;
	explain: string;
	example: string;
	mistake: string;
	fix: string;
	time?: [beats: number, unit?: number];
	bpm?: number;
	first: Phrase;
	second: Phrase;
	/** Time signature of the second exercise when it differs. */
	secondTime?: [beats: number, unit?: number];
	tune: Tune;
	/** The second exercise is the right hand of exactly these bars. */
	exact?: boolean;
	blind?: boolean;
};
const rows: Row[] = [
	{
		title: "Hai móc đơn trong một phách",
		goal: "Chia một phách thành hai phần bằng nhau.",
		explain:
			"Móc đơn dài nửa phách. Hai móc đơn đi liền được nối bằng một gạch ngang. Đọc một, và, hai, và. Số rơi đúng tiếng gõ, chữ và rơi giữa hai tiếng.",
		example:
			"Trên màn hình, dấu & là chữ và. Một phách ghi 1 & có hai cú nhấn, phách chỉ ghi số có một cú nhấn.",
		mistake: "Dồn hai móc đơn vào sát tiếng gõ rồi chờ.",
		fix: "Đọc to một, và, hai, và thật đều trước, sau đó nhấn phím theo tiếng đọc.",
		first: [
			"Giữ một phím. Xen kẽ phách hai cú nhấn và phách một cú nhấn.",
			"C4:.5 C4:.5 C4 C4:.5 C4:.5 C4 | D4:.5 D4:.5 D4:.5 D4:.5 D4 D4",
			"111111222222",
		],
		second: [
			"Hot Cross Buns. Giữ tốc độ khi vào ô ba có tám móc đơn.",
			"E4 D4 C4:2 | E4 D4 C4:2 | C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 | E4 D4 C4:2",
			"32132111112222321",
		],
		tune: ["hot-cross-buns", "Hot Cross Buns", 1, 4, 72],
		exact: true,
	},
	{
		title: "Móc đơn đi liền bậc",
		goal: "Đổi ngón đều trên các móc đơn.",
		explain:
			"Khi hai móc đơn là hai nốt khác nhau, ngón sau phải sẵn sàng trước chữ và. Giữ các ngón sát mặt phím.",
		example: "Đọc một, và rồi đặt Đô vào một, Rê vào chữ và.",
		mistake: "Ngón út hoặc áp út vào trễ hơn các ngón khác.",
		fix: "Tập riêng hai ngón yếu ở 40 BPM, sau đó ghép lại cả câu.",
		first: [
			"Đi lên và đi xuống trong năm ngón, mỗi phách hai nốt.",
			"C4:.5 D4:.5 E4 E4:.5 D4:.5 C4 | C4:.5 D4:.5 E4:.5 F4:.5 G4:2",
			"12332112345",
		],
		second: [
			"Frère Jacques. Hai ô đầu dùng nốt đen, hai ô sau xen móc đơn.",
			"E4 F4 G4:2 | E4 F4 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4",
			"234234454321454321",
		],
		tune: ["are-you-sleeping", "Are You Sleeping? (Frère Jacques)", 3, 6, 84],
		exact: true,
	},
	{
		title: "Dấu lặng đơn",
		goal: "Im đúng nửa phách rồi vào lại.",
		explain:
			"Dấu lặng đơn dài nửa phách, bằng một móc đơn. Nhả phím đúng chữ và rồi vào phách sau đúng tiếng gõ.",
		example:
			"Đô rồi nghỉ, Rê rồi nghỉ. Miệng vẫn đọc đủ một, và, hai, và dù tay chỉ nhấn ở các số.",
		mistake: "Giữ phím lấp vào khoảng lặng.",
		fix: "Nói chữ nghỉ vào đúng chữ và, đồng thời nhấc ngón khỏi phím.",
		first: [
			"Nhấn đầu phách, nghỉ nửa phách sau. Kết bằng một nốt đủ hai phách.",
			"C4:.5 r:.5 D4:.5 r:.5 E4:.5 r:.5 F4:.5 r:.5 | G4:.5 r:.5 E4:.5 r:.5 C4:2",
			"1234531",
		],
		second: [
			"Joy to the World, nhịp hai phách. Nghỉ một phách rưỡi rồi vào ở chữ và của phách hai.",
			"C5:2 | r:1.5 C5:.5 | C5:.5 B4:.5 A4:.5 G4:.5",
			"555432",
		],
		secondTime: [2],
		tune: ["joy-to-the-world", "Joy to the World", 7, 9, 72],
		exact: true,
	},
	{
		title: "Vào ở nửa sau của phách",
		goal: "Nhấn giữa hai tiếng gõ mà không bị kéo về phách.",
		explain:
			"Nửa sau của phách gọi là phách yếu. Tiếng gõ rơi vào khoảng lặng, tay nhấn ở chữ và.",
		example:
			"Nghe tiếng gõ như lúc chân chạm sàn và nốt nhạc như lúc nhấc chân lên.",
		mistake: "Nhấn trùng tiếng gõ thay vì chờ chữ và.",
		fix: "Gõ chân theo số, vỗ tay ở chữ và. Khi hai việc tách nhau rõ, chuyển lên đàn.",
		first: [
			"Bốn nốt đầu đều vào ở chữ và. Ô sau trở lại đầu phách.",
			"r:.5 C4:.5 r:.5 D4:.5 r:.5 E4:.5 r:.5 F4:.5 | G4:2 C4:2",
			"123451",
		],
		second: [
			"Swan Lake. Sau nốt La, nghỉ nửa phách rồi vào Rê ở chữ và.",
			"A4:2 r:.5 D5:.5 C5:.5 B4:.5 | E5:2 A4:.5 B4:.5 C5:.5 D5:.5",
			"143251234",
		],
		tune: ["swan-lake", "Swan Lake · Chủ đề thiên nga", 4, 5, 76],
		exact: true,
	},
	{
		title: "Dấu nối trường độ",
		goal: "Giữ một nốt đi qua vạch nhịp mà không nhấn lại.",
		explain:
			"Dấu nối là đường cong giữa hai nốt cùng cao độ. Chỉ nhấn nốt đầu và giữ hết tổng độ dài của cả hai.",
		example: "Mi hai phách nối với Mi một phách thành một tiếng dài ba phách.",
		mistake: "Nhấn lại nốt thứ hai của dấu nối.",
		fix: "Đọc to số phách trong lúc giữ phím. Chỉ nhấc ngón khi tới nốt có tên khác.",
		first: [
			"Mi kéo từ ô một sang phách đầu của ô hai.",
			"C4 D4 E4:2~ | E4 D4 C4:2",
			"12321",
		],
		second: [
			"Sol kéo dài thêm nửa phách sang phách ba. Nốt sau vào ở chữ và.",
			"E4 G4~ G4:.5 F4:.5 E4 | D4 F4~ F4:.5 E4:.5 D4 | C4:4",
			"354324321",
		],
		tune: ["old-macdonald", "Old MacDonald Had a Farm", 3, 4, 96],
	},
	{
		title: "Nốt đen chấm dôi",
		goal: "Giữ một phách rưỡi rồi vào móc đơn.",
		explain:
			"Dấu chấm kéo dài nốt thêm một nửa giá trị của nó. Nốt đen chấm dôi dài một phách rưỡi, móc đơn theo sau lấp nốt nửa phách còn lại.",
		example: "Đếm một, và, hai trên cùng một phím, rồi đổi phím ở chữ và.",
		mistake: "Rút nốt chấm dôi thành một phách, làm hai nốt dài bằng nhau.",
		fix: "Chơi ba móc đơn cùng tên rồi một móc đơn mới. Lần sau nối ba nốt đầu thành một.",
		first: [
			"Dài rồi ngắn trên hai nốt liền nhau, kết ở nốt trắng.",
			"C4:1.5 D4:.5 E4:2 | E4:1.5 D4:.5 C4:2",
			"123321",
		],
		second: [
			"Ode to Joy. Ba ô nốt đen dẫn tới nốt chấm dôi ở ô bốn.",
			"E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2",
			"334554321123322",
		],
		tune: ["ode-to-joy", "Ode to Joy", 1, 4, 96],
		exact: true,
	},
	{
		title: "Chấm dôi ở đầu câu",
		goal: "Vào câu bằng nốt chấm dôi mà không vội.",
		explain:
			"Nốt đầu dài hơn hẳn các nốt sau tạo cảm giác tựa vào rồi đi tiếp. Nghĩ trước chữ và của phách hai ngay từ lúc nhấn nốt đầu.",
		example: "Sol dài, La ngắn, rồi Sol, Fa mỗi nốt một phách.",
		mistake: "Chơi các phách sau nhanh hơn để bù nốt dài.",
		fix: "Gõ chân bốn phách đều trong lúc chỉ hát câu nhạc, sau đó mới chơi.",
		first: [
			"Hai câu cùng tiết tấu, câu sau thấp hơn.",
			"G4:1.5 A4:.5 G4 F4 | E4:1.5 F4:.5 E4 D4",
			"45432321",
		],
		second: [
			"London Bridge. Chỉ ô đầu có chấm dôi, giữ nhịp khi ba ô sau đều hơn.",
			"G4:1.5 A4:.5 G4 F4 | E4 F4 G4:2 | D4 E4 F4:2 | E4 F4 G4:2",
			"4543234123234",
		],
		tune: ["london-bridge", "London Bridge Is Falling Down", 1, 4, 92],
		exact: true,
	},
	{
		title: "Nhịp 3/4",
		goal: "Cảm nhận ba phách với phách một mạnh hơn.",
		explain:
			"Số 3 ở trên cho biết mỗi ô có ba phách, số 4 ở dưới cho biết mỗi phách là một nốt đen. Phách một nặng, phách hai và ba nhẹ. Tiếng đếm vào có ba tiếng.",
		example: "Đọc MỘT, hai, ba như bước nhảy valse.",
		mistake: "Thêm phách thứ tư ở cuối ô.",
		fix: "Nhấn nhẹ hơn ở hai và ba, rồi vào ngay phách một của ô sau.",
		time: [3],
		first: [
			"Bước vào ở phách một, lặp lại nhẹ ở hai và ba.",
			"C4 E4 E4 | D4 F4 F4 | E4 G4 G4 | C4:3",
			"1332443551",
		],
		second: [
			"We Wish You a Merry Christmas. Nốt trắng dài hai phách, còn một phách cho nốt cuối ô.",
			"C5 C5 C5 | B4:2 B4 | C5 B4 A4 | G4:2 D5",
			"4443343215",
		],
		tune: ["merry-christmas", "We Wish You a Merry Christmas", 10, 13, 112],
		exact: true,
	},
	{
		title: "Móc đơn trong nhịp 3/4",
		goal: "Giữ ba phách rõ khi thêm móc đơn.",
		explain:
			"Móc đơn chia phách như trong nhịp 4/4. Đọc một, và, hai, và, ba, và rồi trở lại một.",
		example: "Bốn móc đơn ở phách hai và ba dẫn vào phách một của ô sau.",
		mistake: "Nhấn mạnh mọi móc đơn làm mất phách một.",
		fix: "Chỉ đọc to số một. Các tiếng còn lại đọc thầm.",
		time: [3],
		first: [
			"Hai móc đơn đầu ô, hai nốt đen sau đó.",
			"C4:.5 D4:.5 E4 C4 | D4:.5 E4:.5 F4 D4 | E4:.5 F4:.5 G4 E4 | C4:3",
			"1231234234531",
		],
		second: [
			"Đoạn mở đầu của We Wish You a Merry Christmas, móc đơn ở phách hai và ba.",
			"C5 C5:.5 D5:.5 C5:.5 B4:.5 | A4 A4 A4 | D5 D5:.5 E5:.5 D5:.5 C5:.5 | B4 G4 G4",
			"3343211144543211",
		],
		tune: ["merry-christmas", "We Wish You a Merry Christmas", 2, 5, 112],
		exact: true,
	},
	{
		title: "Nhịp 6/8",
		goal: "Nghe hai phách lớn, mỗi phách chia ba.",
		explain:
			"Mỗi ô có sáu móc đơn, gom thành hai nhóm ba. Một phách lớn dài bằng nốt đen chấm dôi. Máy gõ hai tiếng mỗi ô, bạn đọc 1 la li, 2 la li.",
		example: "Số rơi đúng tiếng gõ. La và li chia đều khoảng còn lại.",
		mistake: "Đếm thành sáu phách nặng bằng nhau hoặc ba nhóm hai.",
		fix: "Lắc nhẹ người sang trái ở 1, sang phải ở 2, đọc la li ở giữa.",
		time: [6, 8],
		bpm: 50,
		first: [
			"Ba nốt trên mỗi phách lớn, sau đó hai nốt dài trọn phách.",
			"C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 | E4:1.5 C4:1.5",
			"11122231",
		],
		second: [
			"Row, Row, Row Your Boat, đoạn đi xuống. Mỗi nốt lặp ba lần trên một phách.",
			"C5:.5 C5:.5 C5:.5 G4:.5 G4:.5 G4:.5 | E4:.5 E4:.5 E4:.5 C4:.5 C4:.5 C4:.5",
			"555333222111",
		],
		tune: ["row-your-boat", "Row, Row, Row Your Boat", 5, 6, 84],
		exact: true,
	},
	{
		title: "Dài ngắn trong nhịp 6/8",
		goal: "Chơi nốt đen rồi móc đơn trên một phách lớn.",
		explain:
			"Trong nhịp 6/8, nốt đen chiếm hai phần ba phách, móc đơn chiếm phần còn lại. Đọc 1 la li, nhấn ở 1 và ở li.",
		example: "Cảm giác đung đưa: dài, ngắn, dài, ngắn.",
		mistake: "Chia đôi phách thành hai nốt bằng nhau.",
		fix: "Chơi đủ ba nốt lặp trước, rồi giữ phím qua chữ la.",
		time: [6, 8],
		bpm: 50,
		first: [
			"Dài rồi ngắn khi đi lên, kết bằng hai nốt trọn phách.",
			"C4 D4:.5 E4 F4:.5 | G4:1.5 C4:1.5",
			"123451",
		],
		second: [
			"Mở đầu Row, Row, Row Your Boat. Nốt cuối dài cả ô.",
			"C4:1.5 C4:1.5 | C4 D4:.5 E4:1.5 | E4 D4:.5 E4 F4:.5 | G4:3",
			"1112332345",
		],
		tune: ["row-your-boat", "Row, Row, Row Your Boat", 1, 4, 84],
		exact: true,
	},
	{
		title: "Bốn móc kép trong một phách",
		goal: "Chia một phách thành bốn phần đều.",
		explain:
			"Móc kép dài một phần tư phách và có hai gạch nối. Đọc 1 e & a. Bắt đầu chậm để cả bốn tiếng nghe rõ như nhau.",
		example:
			"Số ở tiếng gõ, & ở giữa phách như móc đơn. Chữ e và chữ a nằm xen giữa.",
		mistake: "Căng cổ tay và nhấn mạnh từng nốt.",
		fix: "Giảm về 40 BPM, chơi nhẹ, để ngón chỉ nhấc vừa đủ cho phím nảy lên.",
		bpm: 50,
		first: [
			"Một phách bốn nốt, một phách một nốt.",
			"C4:.25 D4:.25 E4:.25 F4:.25 G4 G4:.25 F4:.25 E4:.25 D4:.25 C4 | C4:.25 D4:.25 C4:.25 D4:.25 E4 D4:.25 E4:.25 D4:.25 C4:.25 C4",
			"12345543211212323211",
		],
		second: [
			"So sánh hai móc đơn với bốn móc kép trong cùng một phách.",
			"C4:.5 E4:.5 C4:.25 D4:.25 E4:.25 F4:.25 G4:2 | G4:.5 E4:.5 G4:.25 F4:.25 E4:.25 D4:.25 C4:2",
			"13123455354321",
		],
		tune: ["bach-846", "Prelude Đô trưởng · BWV 846", 1, 1, 56],
	},
	{
		title: "Móc đơn và hai móc kép",
		goal: "Ghép một nốt dài với hai nốt ngắn trong một phách.",
		explain:
			"Một móc đơn và hai móc kép vừa đủ một phách. Đọc 1 & a, nhấn ở cả ba tiếng.",
		example: "Nửa đầu phách có một nốt, nửa sau có hai nốt.",
		mistake: "Chơi thành ba nốt dài bằng nhau.",
		fix: "Đọc 1 e & a đủ bốn tiếng nhưng bỏ cú nhấn ở chữ e.",
		bpm: 50,
		first: [
			"Lặp cùng một hình tiết tấu khi đi lên rồi đi xuống.",
			"C4:.5 D4:.25 E4:.25 F4 F4:.5 E4:.25 D4:.25 C4 | E4:.5 F4:.25 G4:.25 G4 C4:2",
			"1234432134551",
		],
		second: [
			"Joy to the World, nhịp hai phách. Hai móc kép luôn dẫn sang phách sau.",
			"E4:.5 E4:.5 E4:.5 E4:.25 F4:.25 | G4:1.5 F4:.25 E4:.25 | D4:.5 D4:.5 D4:.5 D4:.25 E4:.25 | F4:1.5 E4:.25 D4:.25",
			"3333454322223432",
		],
		secondTime: [2],
		tune: ["joy-to-the-world", "Joy to the World", 13, 16, 72],
		exact: true,
	},
	{
		title: "Móc đơn chấm dôi",
		goal: "Chơi cặp nốt dài ngắn trong một phách.",
		explain:
			"Móc đơn chấm dôi chiếm ba phần tư phách, móc kép chiếm phần cuối. Đọc 1 e & a, nhấn ở 1 và ở a.",
		example: "Nốt ngắn đứng sát phách sau và như rơi vào nó.",
		mistake: "Để nốt ngắn vào sớm, nghe như chùm ba.",
		fix: "Chờ hết chữ & rồi mới nhấn. Tập trên một phím trước khi đổi nốt.",
		bpm: 50,
		first: [
			"Hai cặp dài ngắn rồi một nốt trắng.",
			"C4:.75 D4:.25 E4:.75 F4:.25 G4:2 | G4:.75 F4:.25 E4:.75 D4:.25 C4:2",
			"1234554321",
		],
		second: [
			"New World Symphony. Giữ chậm và để nốt ngắn thật nhẹ.",
			"E4:.75 G4:.25 G4 E4:.75 D4:.25 C4 | D4:.75 E4:.25 G4:.75 E4:.25 D4:2",
			"35532123532",
		],
		tune: ["new-world-largo", "New World Symphony · Largo", 1, 2, 50],
		exact: true,
	},
	{
		title: "Chấm dôi trong nhịp 6/8",
		goal: "Chơi hình đung đưa của bài hát ru.",
		explain:
			"Một phách lớn gồm móc đơn chấm dôi, móc kép và móc đơn. Trên màn hình, chữ ta là nốt móc kép nằm giữa la và li.",
		example: "Sol dài, La rất ngắn, Sol vừa, rồi Mi nghỉ trọn phách hai.",
		mistake: "Chơi ba nốt đều nhau.",
		fix: "Chơi ba móc đơn lặp trước. Sau đó kéo nốt đầu dài thêm và để nốt giữa sát nốt cuối.",
		time: [6, 8],
		bpm: 45,
		first: [
			"Hai lần hình đung đưa, sau đó hai nốt trọn phách.",
			"C4:.75 D4:.25 C4:.5 E4:.75 F4:.25 E4:.5 | D4:1.5 C4:1.5",
			"12134321",
		],
		second: [
			"Silent Night. Hai ô đầu giống nhau, hai ô sau dùng hình dài ngắn.",
			"G4:.75 A4:.25 G4:.5 E4:1.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | D5 D5:.5 B4:1.5 | C5 C5:.5 G4:1.5",
			"34313431553441",
		],
		tune: ["silent-night", "Silent Night", 1, 4, 54],
		exact: true,
	},
	{
		title: "Đảo phách",
		goal: "Giữ nốt dài bắt đầu ở phách yếu.",
		explain:
			"Đảo phách là khi nốt dài vào ở chữ và rồi kéo qua tiếng gõ kế tiếp. Trọng tâm bị dời khỏi phách mạnh nên câu nhạc có lực đẩy.",
		example:
			"Ngắn, dài, ngắn. Tiếng gõ của phách hai vang lên khi tay đang giữ nốt dài.",
		mistake: "Nhấn lại khi nghe tiếng gõ ở giữa nốt dài.",
		fix: "Chơi bốn móc đơn, rồi nối nốt hai với nốt ba thành một.",
		first: [
			"Hình ngắn, dài, ngắn trên một phím, rồi hai nốt đen.",
			"C4:.5 C4 C4:.5 C4 C4 | D4:.5 D4 D4:.5 D4 C4",
			"1111122221",
		],
		second: [
			"Đổi nốt trong hình đảo phách, kết ở nốt trắng.",
			"E4:.5 G4 E4:.5 D4 C4 | D4:.5 F4 D4:.5 E4:2",
			"353212423",
		],
		tune: ["dau-truong-anh-sang", "Đấu trường ánh sáng", 1, 2, 96],
	},
	{
		title: "Chùm ba",
		goal: "Chia một phách thành ba phần đều.",
		explain:
			"Chùm ba có số 3 trên gạch nối. Ba nốt chia đều một phách vốn chỉ chứa hai móc đơn. Đọc 1 la li.",
		example: "Ba nốt lăn đều từ tiếng gõ này sang tiếng gõ sau.",
		mistake: "Chơi hai nốt nhanh rồi một nốt dài.",
		fix: "Nói một từ ba âm đều nhau trên mỗi tiếng gõ, rồi đặt ngón theo từng âm.",
		bpm: 50,
		first: [
			"Một phách chùm ba, một phách nốt đen.",
			"C4:t D4:t E4:t F4 E4:t D4:t C4:t C4 | C4:t D4:t E4:t G4 E4:t D4:t C4:t C4",
			"1234321112353211",
		],
		second: [
			"Câu nhạc lăn bằng chùm ba, dừng ở nốt trắng.",
			"E4:t F4:t G4:t E4:t F4:t G4:t G4:2 | G4:t F4:t E4:t F4:t E4:t D4:t C4:2",
			"34534555434321",
		],
		tune: ["vet-sao", "Vệt sao", 1, 2, 70],
	},
	{
		title: "Đổi giữa hai và ba",
		goal: "Giữ phách đều khi đổi từ móc đơn sang chùm ba.",
		explain:
			"Độ dài phách không đổi, chỉ số nốt trong phách thay đổi. Nghe tiếng gõ như điểm neo và điều chỉnh các nốt ở giữa.",
		example: "Phách hai đọc 2 &, phách ba đọc 3 la li.",
		mistake: "Tăng tốc cả câu khi vào chùm ba.",
		fix: "Đọc riêng hai phách liền nhau nhiều lần: 1 &, 2 la li.",
		bpm: 50,
		first: [
			"Một nốt, hai nốt, ba nốt rồi trở về một nốt.",
			"C4 C4:.5 C4:.5 C4:t C4:t C4:t C4 | D4 D4:.5 D4:.5 D4:t D4:t D4:t C4",
			"11111112222221",
		],
		second: [
			"Đổi kiểu chia phách khi giai điệu đi lên và đi xuống.",
			"C4:.5 D4:.5 E4:t F4:t G4:t E4:2 | G4:.5 F4:.5 E4:t F4:t E4:t D4:2",
			"123453543432",
		],
		tune: ["greensleeves", "Greensleeves", 2, 3, 66],
	},
	{
		title: "Thang chia phách",
		goal: "Chuyển mượt giữa bốn cách chia một phách.",
		explain:
			"Chơi lần lượt một, hai, ba và bốn nốt trên mỗi phách. Tay nhanh dần nhưng tiếng gõ đứng yên.",
		example: "Đọc 1, rồi 2 &, rồi 3 la li, rồi 4 e & a.",
		mistake: "Bắt đầu quá nhanh nên móc kép bị dồn.",
		fix: "Chọn tốc độ theo phách bốn nốt. Phách đó thoải mái thì cả câu thoải mái.",
		bpm: 45,
		first: [
			"Lên thang một, hai, ba, bốn nốt trên một phím rồi nghỉ ở nốt dài.",
			"C4 C4:.5 C4:.5 C4:t C4:t C4:t C4:.25 C4:.25 C4:.25 C4:.25 | C4:4",
			"11111111111",
		],
		second: [
			"Oh! Susanna. Tự nhận ra nốt đen, chấm dôi, nốt dài và móc đơn.",
			"E4 G4 G4:1.5 A4:.5 | G4 E4 C4:1.5 D4:.5 | E4 E4 D4 C4 | D4:3 C4:.5 D4:.5",
			"244542123321212",
		],
		tune: ["oh-susanna", "Oh! Susanna", 2, 5, 108],
		exact: true,
	},
	{
		title: "Kiểm tra tiết tấu",
		goal: "Đọc và chơi tiết tấu trộn khi đã tắt chỉ phím.",
		explain:
			"Trước khi chơi, xem số chỉ nhịp, tìm phách có nhiều nốt nhất và chọn tốc độ theo phách đó. Đọc cả câu một lần bằng miệng.",
		example:
			"Câu đầu ở nhịp 3/4 có móc đơn, chấm dôi và dấu lặng. Câu sau ở nhịp 4/4.",
		mistake: "Vào ngay mà chưa đọc trước ô khó nhất.",
		fix: "Đánh dấu ô bị vấp, quay lại bài dạy hình tiết tấu đó rồi thử lại.",
		time: [3],
		first: [
			"Bốn ô nhịp 3/4 trộn các hình tiết tấu đã học.",
			"C4:1.5 D4:.5 E4 | E4:.5 F4:.5 G4 r | G4:.5 E4:.5 F4:.5 D4:.5 E4 | C4:3",
			"123345534231",
		],
		second: [
			"Jingle Bells ở nhịp 4/4, không chỉ phím.",
			"F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2",
			"444443333322325",
		],
		secondTime: [4],
		tune: ["jingle-bells", "Jingle Bells", 5, 8, 100],
		exact: true,
		blind: true,
	},
];
const criterion =
	"Đúng mọi nốt quanh thời điểm cần nhấn, không thừa nốt. Được sớm hoặc muộn tối đa 150 mili giây, ít hơn khi nốt nhanh. Nhả phím trước khoảng nghỉ, giữ nốt dài đủ số phách.";
export const rhythm = (): Lesson[] =>
	rows.map((row, i) => {
		const n = rhythmStart + i;
		const id = String(n);
		const exercise = (
			[prompt, source, fingers]: Phrase,
			step: number,
			time: [number, number?],
		): Exercise => {
			const m = meter(...time);
			const key = `${id}-${step}`;
			return {
				id: key,
				prompt,
				criterion,
				kind: "pulse",
				blind: step === 2 && Boolean(row.blind),
				hand: "P",
				meter: m,
				bpm: row.bpm,
				source,
				...compose(key, source, fingers, m),
			};
		};
		const time = row.time ?? [4];
		const { title, goal, explain, example, mistake, fix } = row;
		return {
			id,
			title,
			goal,
			explain,
			example,
			mistake,
			fix,
			chapter: chapterOf(n),
			skill: `piano-${id}`,
			requires: [i ? String(n - 1) : "44"],
			version: 1,
			exercises: [
				exercise(row.first, 1, time),
				exercise(row.second, 2, row.secondTime ?? time),
			],
		};
	});
export const tunes = rows.map(({ tune: [id, title, a, b, bpm], exact }) => ({
	id,
	title,
	a,
	b,
	bpm,
	exact: Boolean(exact),
}));
