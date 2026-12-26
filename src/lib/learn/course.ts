import type { Target } from "../practice/score";
import { advanced } from "./advanced";
import { ends, chapterOf } from "./repertoire";
export { chapters } from "./repertoire";
export type Exercise = {
	id: string;
	prompt: string;
	kind: "self" | "keys" | "pulse" | "pedal";
	pattern: number[];
	chords?: number[][];
	part?: Target[];
	blind: boolean;
	hand: "T" | "P" | "TP";
	criterion: string;
};
// One slot per beat. Zero is a rest and -1 carries the preceding key.
type Task = Omit<Exercise, "id">;
const self = (prompt: string): Task => ({
	prompt,
	kind: "self",
	pattern: [],
	blind: false,
	hand: "TP",
	criterion: "Tự kiểm tra rồi xác nhận khi bạn làm được cả yêu cầu.",
});
const keys = (
	prompt: string,
	pattern: number[],
	blind = false,
	hand: Task["hand"] = "P",
): Task => ({
	prompt,
	pattern,
	blind,
	hand,
	kind: "keys",
	criterion: blind
		? "Chơi và nhả đúng toàn bộ dãy ngay từ lần nhấn đầu."
		: "Nhấn rồi nhả đúng từng phím theo thứ tự. Có thể sửa nếu nhầm.",
});
const pulse = (
	prompt: string,
	pattern: number[],
	hand: Task["hand"] = "P",
	blind = false,
): Task => ({
	prompt,
	pattern,
	blind,
	hand,
	kind: "pulse",
	criterion: `Đúng mọi nốt trong khoảng sớm hoặc muộn 150 mili giây, không thừa nốt.${pattern.includes(-1) ? " Giữ nốt dài đến sát phách tiếp theo sau phần giữ." : ""}`,
});
function lesson(
	id: string,
	title: string,
	goal: string,
	explain: string,
	example: string,
	mistake: string,
	fix: string,
	first: Task,
	second: Task,
) {
	const n = Number(id);
	return {
		id,
		title,
		goal,
		explain,
		example,
		mistake,
		fix,
		version: 1,
		chapter: chapterOf(n),
		skill: `piano-${id}`,
		requires: n > 1 ? [String(n - 1).padStart(2, "0")] : [],
		exercises: [first, second].map(
			(e, i): Exercise => ({ ...e, id: `${id}-${i + 1}` }),
		),
	};
}
export type Lesson = ReturnType<typeof lesson>;
const initial = [
	lesson(
		"01",
		"Kết nối cây đàn",
		"Nhìn thấy ứng dụng nhận phím bạn vừa chơi.",
		"MIDI là dữ liệu nhấn và nhả phím. Bật Yamaha YDP-105, nối cổng USB TO HOST dưới đàn với máy bằng cáp USB-B sang USB-C. Chọn Kết nối đàn và cho phép truy cập.",
		"Nhấn một phím trắng rồi buông. Nếu chưa có đàn, chạm bàn phím mô phỏng để học thử.",
		"Đàn phát tiếng nhưng phím trên màn hình đứng yên.",
		"Kiểm tra cáp dữ liệu và chọn cổng Yamaha hoặc ARIUS. Thử Chrome hoặc Edge trên máy tính.",
		self(
			"Kiểm tra dây và nguồn. Nếu học mô phỏng, xác nhận bạn đã tìm thấy bàn phím trên màn hình.",
		),
		keys("Nhấn phím có chấm sáng rồi nhả. Quan sát phím đổi màu.", [60]),
	),
	lesson(
		"02",
		"Ngồi đúng khoảng cách",
		"Tìm vị trí ngồi cho phép hai tay di chuyển thoải mái.",
		"Ngồi ở nửa trước ghế, thân hướng vào giữa đàn. Đặt hai chân vững và để cánh tay buông tự nhiên.",
		"Đưa hai bàn tay lên phím. Cẳng tay gần song song mặt sàn, khuỷu hơi ở trước thân.",
		"Phải rướn người hoặc co khuỷu sát sườn.",
		"Dịch ghế từng chút rồi thử lại khi hai vai đã thả lỏng.",
		self("Đặt chân vững, ngồi cân bằng và thử nhấc hai tay khỏi đàn."),
		self(
			"Đưa tay tới hai phía đàn. Kiểm tra bạn không cần nhún vai hay rướn lưng.",
		),
	),
	lesson(
		"03",
		"Thả lỏng vai và cổ tay",
		"Chơi một phím với cổ tay ở vị trí tự nhiên.",
		"Để vai hạ xuống. Nhìn ngang, mu bàn tay nối nhẹ với cẳng tay. Các ngón cong như khi ôm một quả bóng nhỏ.",
		"Thở ra, để đầu ngón chạm phím trước khi nhấn. Sau đó buông phím và thả tay.",
		"Cổ tay gập sâu hoặc vai nhấc theo ngón.",
		"Dừng lại, buông tay xuống rồi đặt lên phím nhẹ hơn.",
		self("Nhìn từ bên cạnh và kiểm tra cổ tay không gập lên hoặc xuống."),
		self(
			"Chơi ba lần thật nhẹ. Tự kiểm tra vai vẫn thả lỏng và bàn tay còn cong mềm.",
		),
	),
	lesson(
		"04",
		"Nhớ số ngón",
		"Gọi đúng số ngón trên cả hai tay.",
		"Mỗi tay có cùng cách đánh số từ ngón cái đến ngón út. T là tay trái và P là tay phải.",
		"P1 là ngón cái phải. T5 là ngón út trái. Ngón giữa của mỗi tay đều mang số 3.",
		"Đếm tay trái từ trái sang phải như tay phải.",
		"Luôn bắt đầu từ ngón cái và đi dần ra ngoài.",
		self(
			"Úp hai tay lên đùi. Lần lượt nhấc P1, P3, P5 rồi kiểm tra theo hình.",
		),
		self(
			"Không nhìn hình, nhấc T5, T2, T1. Đối chiếu với ngón út, trỏ và cái.",
		),
	),
	lesson(
		"05",
		"Nhóm hai phím đen",
		"Tách nhóm hai khỏi nhóm ba bằng mắt và tai.",
		"Các phím đen chia thành cụm hai và ba. Một khoảng trắng rộng ngăn các cụm. Bắt đầu với cụm hai gần giữa đàn.",
		"Dùng ngón trỏ và giữa tay phải chơi hai phím đen liền nhau, từ trái qua phải.",
		"Chọn hai phím đầu của cụm ba.",
		"Đếm toàn bộ phím đen giữa hai khoảng rộng trước khi chơi.",
		keys("Chơi lần lượt hai phím đen được chỉ ở giữa đàn.", [61, 63]),
		keys(
			"Tìm nhóm hai ngay bên trái nhóm vừa chơi. Nhấn từ trái sang phải.",
			[49, 51],
			true,
		),
	),
	lesson(
		"06",
		"Nhóm ba phím đen",
		"Tìm ba phím đen liên tiếp ở hai vùng khác nhau.",
		"Từ cụm hai, nhìn sang phải qua khoảng rộng. Ba phím đen tiếp theo tạo một cụm.",
		"Chơi từ trái sang phải bằng ngón trỏ, giữa và áp út. Rồi thử đi ngược lại.",
		"Bỏ qua phím giữa khi đổi hướng.",
		"Chạm trước cả ba phím bằng ba đầu ngón rồi mới bắt đầu.",
		keys(
			"Chơi nhóm ba bên phải vùng giữa, từ thấp đến cao (trái sang phải).",
			[66, 68, 70],
		),
		keys(
			"Tìm cụm ba kế bên về bên trái. Chơi từ phải sang trái.",
			[58, 56, 54],
			true,
			"T",
		),
	),
	lesson(
		"07",
		"Tìm Đô giữa",
		"Tự tìm Đô giữa khi đã tắt dấu chỉ phím.",
		"Đô là phím trắng nằm sát bên trái một nhóm hai phím đen. Đô giữa có ký hiệu C4. C là tên chữ của Đô, số 4 chỉ vùng âm.",
		"Từ giữa bàn phím, tìm cụm hai rồi trượt sang phím trắng sát bên trái.",
		"Tìm đúng Đô nhưng ở vùng thấp hoặc cao hơn.",
		"Sang nhóm hai kế bên theo hướng được báo rồi thử lại.",
		keys(
			"Quan sát hai phím đen có chấm. Chơi Đô giữa ngay bên trái nhóm.",
			[60],
		),
		keys("Tự tìm Đô giữa và nhả phím khi đã chắc chắn.", [60], true),
	),
	lesson(
		"08",
		"Khoảng cách quãng tám",
		"Phân biệt ba phím Đô liền vùng.",
		"Quãng tám là khoảng từ một nốt tới nốt cùng tên gần nhất về một phía. Tính cả hai đầu, từ Đô đến Đô có tám phím trắng.",
		"C3 thấp hơn C4 một quãng tám. C5 cao hơn C4 một quãng tám.",
		"Đếm tám bước sau phím xuất phát.",
		"Tính Đô đầu là một. Kiểm tra vị trí với cụm hai phím đen.",
		keys("Đi từ Đô thấp qua Đô giữa đến Đô cao.", [48, 60, 72]),
		keys("Từ Đô giữa, lên một quãng tám rồi về điểm đầu.", [60, 72, 60], true),
	),
	lesson(
		"09",
		"Ba ngón tay phải",
		"Chơi ba phím liền bằng tay phải.",
		"Đặt P1 lên C4. Hai phím trắng tiếp theo về bên phải là Rê (D4) và Mi (E4). Đặt P2 và P3 lên đó.",
		"Chơi Đô, Rê, Mi bằng ngón 1, 2, 3. Giữ tay trên cùng một vị trí.",
		"Dời ngón cái qua cả ba phím.",
		"Để từng đầu ngón chạm sẵn vào phím của mình.",
		keys("Tay phải đi lên bằng 1, 2, 3.", [60, 62, 64]),
		keys(
			"Tay phải đi về rồi trở lại Mi bằng 3, 2, 1, 2, 3.",
			[64, 62, 60, 62, 64],
		),
	),
	lesson(
		"10",
		"Ba ngón tay trái",
		"Chơi ba nốt dưới Đô giữa bằng tay trái.",
		"Đặt T5 lên C3. T4 trên Rê thấp, T3 trên Mi thấp. Khi đi sang phải, số ngón tay trái giảm dần.",
		"T5, T4, T3 tương ứng Đô, Rê, Mi ở vùng thấp.",
		"Đặt ngón cái lên C3 rồi vắt chéo ngón.",
		"Đặt lại ngón út ở C3. Mở bàn tay nhẹ về bên phải.",
		keys("Tay trái đi lên bằng 5, 4, 3.", [48, 50, 52], false, "T"),
		keys(
			"Trở về Đô thấp bằng 3, 4, 5 rồi lặp nốt Đô.",
			[52, 50, 48, 48],
			false,
			"T",
		),
	),
	lesson(
		"11",
		"Nhấn và nhả phím",
		"Điều khiển cả lúc bắt đầu và kết thúc âm.",
		"Nhấn phím tạo âm. Khi không dùng pedal, nhả phím cho âm tắt dần. Hãy đợi phím trở về trước khi nhấn lại.",
		"Nhấn C4, nhả hẳn rồi mới nhấn C4 lần nữa.",
		"Giữ phím cũ trong lúc ngón sau đã chơi.",
		"Tập chậm từng cặp và quan sát màu phím về trạng thái ban đầu.",
		keys("Chơi Đô giữa ba lần tách rời.", [60, 60, 60]),
		keys("Nhả từng phím trước khi chuyển giữa Đô và Rê.", [60, 62, 60, 62]),
	),
	lesson(
		"12",
		"Pedal vang",
		"Nghe sự khác biệt khi giữ và nhả pedal bên phải.",
		"Pedal là bàn đạp dưới đàn. Pedal phải giúp âm còn ngân khi ngón tay đã rời phím. Để gót chân phải tựa sàn.",
		"Chơi Đô, đạp pedal, nhả Đô, sau đó nhấc chân. Nghe âm ngừng ngân.",
		"Đạp liên tục khiến các âm trộn vào nhau.",
		"Nhả pedal hoàn toàn giữa hai lần thử.",
		keys(
			"Chơi Đô rồi thử lại với pedal. Mô phỏng có nút Pedal vang.",
			[60, 60],
		),
		{
			...keys("Chơi Đô, đạp pedal trước khi nhả phím, rồi nhả pedal.", [60]),
			criterion: "Nhấn Đô, đạp, nhả phím rồi nhả pedal theo đúng thứ tự.",
			kind: "pedal",
		},
	),
	lesson(
		"13",
		"Bảy tên nốt",
		"Đọc tên bảy phím trắng trước khi chơi.",
		"Từ Đô đi sang phải, đọc Đô, Rê, Mi, Fa, Sol, La, Si. Tên chữ tương ứng là C, D, E, F, G, A, B. Sau Si là Đô tiếp theo.",
		"Mi và Fa nằm hai bên khoảng trống giữa nhóm hai và nhóm ba. Si nằm ngay bên trái Đô.",
		"Nhầm Fa với Mi vì giữa chúng không có phím đen.",
		"Tìm cụm ba. Phím trắng sát bên trái là Fa.",
		keys("Đọc và chơi Đô, Rê, Mi, Fa.", [60, 62, 64, 65]),
		keys("Dời tay để chơi Sol, La, Si, Đô cao.", [67, 69, 71, 72]),
	),
	lesson(
		"14",
		"Hướng đi của giai điệu",
		"Nhận ra nốt cao hơn, thấp hơn hoặc lặp lại.",
		"Giai điệu là chuỗi âm ta có thể hát theo. Trên đàn, đi sang phải là lên cao, sang trái là xuống thấp.",
		"Mi, Fa, Sol đi lên. Sol, Fa, Mi đi xuống. Hai Sol liên tiếp ở nguyên chỗ.",
		"Đổi hướng ngay khi gặp hai nốt cùng tên.",
		"Đọc từng cặp nốt. Nếu cùng tên và cùng vùng, nhả rồi chơi lại phím đó.",
		keys("Đi lên từ Mi, lặp Sol rồi trở lại Mi.", [64, 65, 67, 67, 65, 64]),
		keys("Tự chơi Rê, Mi, Mi, Rê, Đô ở vùng giữa.", [62, 64, 64, 62, 60], true),
	),
	lesson(
		"15",
		"Bước liền",
		"Giữ thứ tự khi di chuyển qua các phím trắng kề nhau.",
		"Bước liền nghĩa là đi đến tên nốt kế tiếp, không bỏ qua tên nào. Trong bài này chỉ chơi phím trắng.",
		"Đô đến Rê và Mi đến Fa đều là bước liền dù khoảng phím đen khác nhau.",
		"Chèn phím đen giữa hai tên nốt.",
		"Giữ các đầu ngón ở nửa trước hàng phím trắng.",
		keys("Đi ba bước liền từ Đô giữa tới Fa.", [60, 62, 64, 65]),
		keys("Đi từ Sol xuống Rê rồi lên lại Mi.", [67, 65, 64, 62, 64], true),
	),
	lesson(
		"16",
		"Bước nhảy",
		"Đọc câu có bước liền xen một bước nhảy.",
		"Bước nhảy bỏ qua ít nhất một tên nốt. Đô tới Mi bỏ qua Rê. Đặt cả bàn tay sẵn trên năm phím trắng.",
		"Đô, Mi, Sol dùng P1, P3, P5. Ngón 2 và 4 chỉ chạm nhẹ, không nhấn.",
		"Ấn luôn phím nằm giữa hai nốt đích.",
		"Nói tên nốt bỏ qua, sau đó thử riêng bước nhảy thật chậm.",
		keys("Chơi hai bước nhảy lên rồi trở về.", [60, 64, 67, 64, 60]),
		keys(
			"Đọc và chơi Đô, Rê, Fa, Mi, Đô ở vùng giữa.",
			[60, 62, 65, 64, 60],
			true,
		),
	),
	lesson(
		"17",
		"Giữ phách đều",
		"Chơi bốn âm cách đều theo tiếng gõ.",
		"Phách là một nhịp đập đều. BPM cho biết số phách trong một phút. 60 BPM tương ứng một giây mỗi phách. Máy đếm nhịp phát tiếng gõ làm mốc.",
		"Nghe bốn tiếng đếm trước khi chơi. Sau đó đếm một, hai, ba, bốn và nhấn một lần mỗi tiếng.",
		"Đánh nhanh dần sau tiếng đầu tiên.",
		"Giảm BPM, đếm thành tiếng cùng máy rồi mới dùng tay.",
		pulse("Nhấn Đô giữa đúng bốn phách.", [60, 60, 60, 60]),
		pulse("Luân phiên Đô và Rê trên bốn phách.", [60, 62, 60, 62]),
	),
	lesson(
		"18",
		"Độ dài của nốt",
		"Giữ một nốt trọn hai phách.",
		"Trường độ là thời gian giữ âm. Trong bài này, nốt đen dài một phách và nốt trắng dài hai phách. Ô Giữ nối tiếp nốt trước, không nhấn lại.",
		"Đếm một, hai trên cùng phím Đô. Chuyển sang Rê khi đếm ba.",
		"Gõ lại ở phách phải giữ.",
		"Giữ ngón trên phím trong lúc miệng vẫn đếm đều.",
		pulse("Giữ Đô hai phách rồi Rê hai phách.", [60, -1, 62, -1]),
		pulse("Hai âm ngắn rồi giữ Mi hai phách.", [60, 62, 64, -1]),
	),
	lesson(
		"19",
		"Khoảng lặng",
		"Giữ mạch đếm khi không phát âm.",
		"Dấu nghỉ dành thời gian cho im lặng. Khi thấy ô Nghỉ, buông phím trước đó và tiếp tục đếm trong đầu.",
		"Chơi Đô ở một, nghỉ ở hai, chơi Mi ở ba, nghỉ ở bốn.",
		"Cắt mất phách nghỉ và vào nốt tiếp theo quá sớm.",
		"Nói chữ nghỉ thay cho tên nốt đúng lúc nghe tiếng gõ.",
		pulse("Chơi Đô và Mi ở phách một và ba.", [60, 0, 64, 0]),
		pulse("Chơi hai nốt, nghỉ một phách rồi trở lại Đô.", [64, 62, 0, 60]),
	),
	lesson(
		"20",
		"Vào bài sau tiếng đếm",
		"Vào đúng lúc dù câu nhạc bắt đầu bằng khoảng nghỉ.",
		"Ô nhịp là một nhóm phách. Bài này có bốn phách mỗi ô. Đếm vào là nghe trước một ô để biết tốc độ.",
		"Nghe đủ bốn tiếng. Nếu ô đầu tiên ghi Nghỉ, chờ thêm một tiếng trước nốt đầu.",
		"Nhầm tiếng đếm thứ tư với tiếng bắt đầu bài.",
		"Đếm một vòng để chuẩn bị, sau đó bắt đầu lại từ một.",
		pulse("Sau đếm vào, nghỉ phách một rồi lên ba nốt.", [0, 60, 62, 64]),
		pulse("Đợi hai phách rồi chơi Sol, Mi.", [0, 0, 67, 64]),
	),
	lesson(
		"21",
		"Mẫu năm ngón",
		"Chơi năm nốt liền mà không dịch bàn tay.",
		"Năm ngón phủ năm phím Đô đến Sol. Tay phải đi lên theo số 1 tới 5, tay trái đi lên theo số 5 tới 1.",
		"Đặt các ngón trước, giữ bàn tay mềm. Đổi hướng sau khi chơi Sol một lần.",
		"Đánh Sol hai lần khi quay về.",
		"Nói một lần tên đỉnh của câu rồi đọc ngược các nốt còn lại.",
		keys(
			"Tay phải đi từ Đô giữa tới Sol rồi trở về.",
			[60, 62, 64, 65, 67, 65, 64, 62, 60],
		),
		keys(
			"Tay trái đi từ Đô thấp tới Sol rồi trở về.",
			[48, 50, 52, 53, 55, 53, 52, 50, 48],
			false,
			"T",
		),
	),
	lesson(
		"22",
		"Đổi tay không ngắt nhịp",
		"Chuyển câu giữa tay trái và tay phải.",
		"Đặt tay trái ở vùng C3, tay phải ở vùng C4. Mỗi tay chơi hai phách. Tập chậm, không cần bắt chéo tay.",
		"T chơi Đô thấp và Mi thấp. P trả lời bằng Đô giữa và Mi giữa.",
		"Đợi tay đầu chơi xong mới tìm vị trí tay sau.",
		"Đặt cả hai tay sẵn trước tiếng đếm vào.",
		keys(
			"T chơi Đô, Mi thấp. P đáp Đô, Mi giữa.",
			[48, 52, 60, 64],
			false,
			"TP",
		),
		pulse("Đổi tay sau hai phách, giữ đều tiếng gõ.", [48, 52, 60, 64], "TP"),
	),
	lesson(
		"23",
		"Chân trời mở ra",
		"Chơi hai câu ngắn mang màu sắc nhạc phim.",
		"Câu nhạc là một nhóm nốt tạo thành một ý, giống một câu nói. Trong sáng tác này, âm trầm mở đường cho lời đáp ở vùng cao hơn.",
		"Câu đầu đi từ Đô thấp qua Sol thấp tới Mi giữa và Sol giữa. Câu sau lắng dần về Đô giữa.",
		"Vội chuyển sang tay phải khi vừa nghe âm trầm.",
		"Đếm trọn hai phách tay trái trước mỗi câu đáp.",
		pulse(
			"Câu mở đầu. Tay trái Đô, Sol. Tay phải Mi, Sol.",
			[48, 55, 64, 67],
			"TP",
		),
		pulse(
			"Câu trở về. Tay trái Mi, Sol. Tay phải Rê, Đô.",
			[52, 55, 62, 60],
			"TP",
		),
	),
	lesson(
		"24",
		"Lần biểu diễn đầu tiên",
		"Ghép hai câu và tự chơi tám phách khi tắt chỉ phím.",
		"Giữ hai tay trên cùng vị trí như bài trước. Mỗi ô nhịp bắt đầu ở tay trái và kết thúc ở tay phải. Đọc cả hai ô trước khi vào.",
		"T Đô, Sol · P Mi, Sol. T Mi, Sol · P Rê, Đô. Duy trì tốc độ qua ranh giới giữa hai câu.",
		"Dừng lại để nghĩ sau nốt Sol cao.",
		"Tập riêng hai nốt nối giữa hai câu, Sol giữa sang Mi thấp rồi ghép lại.",
		keys(
			"Ghép hai câu chậm, không cần theo máy đếm.",
			[48, 55, 64, 67, 52, 55, 62, 60],
			false,
			"TP",
		),
		pulse(
			"Chơi liền tám phách, đổi tay sau mỗi hai tiếng. Không có dấu chỉ phím.",
			[48, 55, 64, 67, 52, 55, 62, 60],
			"TP",
			true,
		),
	),
];
const revised = initial.map((l) =>
	l.id === "07"
		? {
				...l,
				version: 2,
				example:
					"Tìm cụm hai phím đen gần giữa đàn. Phím trắng sát bên trái là C4. C3 ở nhóm hai bên trái, C5 ở nhóm hai bên phải.",
			}
		: l,
);
export function validate(course: Lesson[]) {
	if (!ends.slice(1).includes(course.length))
		throw Error("Thiếu bài trong chương");
	const seen = new Set<string>(),
		ids = new Set<string>();
	for (const [index, l] of course.entries()) {
		if (
			l.id !== String(index + 1).padStart(2, "0") ||
			l.requires.some((id) => !seen.has(id)) ||
			!Number.isInteger(l.version) ||
			l.version < 1 ||
			[l.title, l.goal, l.explain, l.example, l.mistake, l.fix, l.skill].some(
				(t) => !t.trim(),
			) ||
			l.exercises.length !== 2 ||
			l.chapter !== chapterOf(index + 1)
		)
			throw Error(`Bài lỗi ${l.id}`);
		seen.add(l.id);
		for (const [i, e] of l.exercises.entries()) {
			if (
				!e.prompt.trim() ||
				!e.criterion.trim() ||
				ids.has(e.id) ||
				e.id !== `${l.id}-${i + 1}` ||
				(e.kind === "self"
					? e.pattern.length !== 0
					: !e.pattern.some((p) => p > 0)) ||
				(!e.part &&
					e.pattern.some(
						(p, j) =>
							!Number.isInteger(p) ||
							!(
								(p >= 48 && p <= 72) ||
								(e.kind === "pulse" &&
									(p === 0 || (p === -1 && e.pattern[j - 1] > 0)))
							),
					))
			)
				throw Error(`Bài tập lỗi ${e.id}`);
			ids.add(e.id);
		}
	}
	return course;
}
export function release(candidate: Lesson[], previous: Lesson[]) {
	try {
		return validate(candidate);
	} catch {
		return validate(previous);
	}
}
const expanded = [...revised, ...advanced()];
export const versions = [
	initial,
	revised,
	...ends.slice(2).map((end) => expanded.slice(0, end)),
];
export const course = validate(versions[versions.length - 1]);

export function lookup(id: string, version: number) {
	for (const release of versions) {
		const l = release[Number(id) - 1];
		if (l?.id === id && l.version === version) return l;
	}
}
