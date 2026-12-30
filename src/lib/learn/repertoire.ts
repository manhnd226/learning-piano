import { tunes } from "./rhythm";

// Four study pieces per chapter. Existing IDs and their scores remain stable.
// The rhythm chapter was added last but is taught right after reading the staff.
export const ends = [12, 24, 44, 68, 92, 112, 144, 168, 188];
const studied = 168;
export const chapters = [
	"Làm quen",
	"Nốt và phách",
	"Đọc khuông",
	"Phối hợp hai tay",
	"Gam và hợp âm",
	"Biểu cảm",
	"Cinematic Piano",
	"Làm chủ tác phẩm",
	"Tiết tấu",
];
export const moods = ["Trầm lắng", "Phiêu lưu", "Hùng tráng", "Cao trào"];
export const groups = [
	"Hợp âm rải và độ đều",
	"Mẫu lặp và độc lập hai tay",
	"Giai điệu nổi và độ ngân",
	"Quãng tám và cao trào",
];
export function chapterOf(n: number) {
	return ends.findIndex((end) => n <= end);
}
export function lessonId(n: number) {
	return String(n).padStart(2, "0");
}
// Each space divides a bar. Digits are white keys from C, zero is a rest.
// Right hand starts on C4, left hand on C3. Letters denote simultaneous tones.
type Study = [
	id: string,
	title: string,
	skill: string,
	bpm: number,
	right: string,
	left: string,
];
export const studies: Study[] = [
	["binh-minh", "Bình minh", "Năm ngón", 80, "", ""],
	[
		"giot-suong",
		"Giọt sương",
		"Tìm Đô giữa",
		50,
		"12 31 23 2 13 32 21 1",
		"0 1 0 5 0 4 5 1",
	],
	[
		"ven-ho",
		"Ven hồ",
		"Đổi ngón",
		55,
		"31 24 35 3 42 31 23 1",
		"1 0 5 0 4 0 5 1",
	],
	[
		"canh-dieu",
		"Cánh diều",
		"Mốc phím",
		60,
		"15 43 25 3 34 53 42 1",
		"1 0 5 0 4 3 5 1",
	],
	["qua-deo", "Qua đèo mây", "Giữ âm trầm", 72, "", ""],
	["hai-dang", "Hải đăng phương Bắc", "Bước nhảy", 64, "", ""],
	[
		"duong-mon",
		"Đường mòn",
		"Phách mạnh",
		65,
		"1230 34 5430 2 3450 53 4320 1",
		"1 4 1 5 6 3 5 1",
	],
	[
		"tram-ga",
		"Trạm ga cuối",
		"Dấu nghỉ",
		70,
		"3035 42 2024 31 5056 53 4023 1",
		"1 5 5 1 4 6 5 1",
	],
	["tinh-tu", "Giữa những vì sao", "Đổi vị trí", 88, "", ""],
	[
		"song-doi",
		"Dòng sông đôi",
		"Khóa Fa",
		60,
		"3 52 4 31 6 42 35 1",
		"1231 2352 4564 1353 6543 2452 5432 1",
	],
	[
		"thu-gui",
		"Thư gửi mùa thu",
		"Trường độ",
		65,
		"35 6 54 3210 24 5 4323 1",
		"13 46 35 1 24 57 45 1",
	],
	[
		"cua-so",
		"Ô cửa sáng",
		"Đọc quãng",
		75,
		"1353 2464 3575 4686 7531 6424 5323 1",
		"1 2 3 4 3 2 5 1",
	],
	[
		"dau-chan",
		"Dấu chân",
		"Cùng phách",
		65,
		"3531 4642 5 32 4642 5753 2432 1",
		"1313 2424 3535 15 4242 5353 55 1",
	],
	[
		"nhan-thu",
		"Cánh nhạn",
		"Luân phiên",
		70,
		"0035 0064 0053 0021 0046 0075 4232 1",
		"1300 2400 3500 1500 4200 5300 5 1",
	],
	[
		"buc-tuong",
		"Thành đá",
		"Hai bè ngược chiều",
		65,
		"5678 8765 6543 2 3456 7654 3212 1",
		"4321 1234 2345 5 5432 1234 5435 1",
	],
	[
		"chuyen-ben",
		"Chuyển bến",
		"Giữ bè",
		75,
		"5 6 75 3 4 6 5432 1",
		"1353 2464 3535 1353 4246 6424 5257 1",
	],
	[
		"tam-giac",
		"Tam giác sáng",
		"Hợp âm ba",
		65,
		"A B C A D B C A",
		"1 2 3 1 6 2 5 1",
	],
	[
		"bac-them",
		"Bậc thềm",
		"Gam Đô trưởng",
		70,
		"1234 5678 8765 4321 3456 5432 3572 1",
		"15 35 46 13 46 25 57 1",
	],
	["bach-846", "Prelude Đô trưởng · BWV 846", "Hợp âm rải", 56, "", ""],
	[
		"mau-nang",
		"Màu nắng",
		"Đổi hợp âm",
		70,
		"1A 2B 3C 5A 4D 2B 5C A",
		"15 24 35 15 46 24 57 1",
	],
	[
		"khoi-lam",
		"Khói lam",
		"Liền tiếng",
		55,
		"3212 3 4565 3 2343 1 2532 1",
		"1 6 4 3 2 4 5 1",
	],
	[
		"mua-bui",
		"Mưa bụi",
		"Đổi pedal",
		60,
		"35 68 75 63 24 65 32 1",
		"15 46 35 61 24 46 52 1",
	],
	[
		"dau-song",
		"Đầu sóng",
		"Nhấn phách",
		70,
		"5035 6046 7057 8035 6054 5032 4032 1",
		"15 24 35 15 46 35 52 1",
	],
	[
		"tinh-giac",
		"Tỉnh giấc",
		"Tăng dần lực",
		75,
		"13 24 35 46 5678 7654 5323 A",
		"1 2 3 4 15 46 57 1",
	],
	[
		"vet-sao",
		"Vệt sao",
		"Rải đều",
		70,
		"13585353 24686464 35787535 53135313 46868464 24642464 25757532 1",
		"1 2 3 1 4 2 5 1",
	],
	[
		"doan-tau",
		"Đoàn tàu đêm",
		"Mẫu lặp",
		80,
		"35 68 7653 2 46 85 6432 1",
		"1515 1515 1515 1515 4242 4242 5252 1",
	],
	[
		"dinh-nui",
		"Đỉnh núi xa",
		"Nổi giai điệu",
		75,
		"58 76 5653 4 68 75 4323 1",
		"1353 1353 3535 4242 4646 3535 5252 1",
	],
	[
		"chan-troi",
		"Qua đường chân trời",
		"Quãng tám",
		80,
		"18 35 18 46 58 78 6752 8",
		"15 35 15 46 35 57 45 1",
	],
	[
		"dong-ho",
		"Đồng hồ cát",
		"Thị tấu",
		65,
		"3203 15 6402 35 4606 53 2423 1",
		"15 61 24 35 46 13 55 1",
	],
	[
		"ban-do",
		"Bản đồ cũ",
		"Nối đoạn",
		75,
		"1325 68 7535 6 6432 46 5323 1",
		"1353 4242 3535 6161 2424 4646 5252 1",
	],
	[
		"cong-thanh",
		"Cổng thành",
		"Giữ mạch",
		80,
		"A5 B6 C7 A8 8765 6432 3575 A",
		"1515 2424 3535 1515 4646 2424 5252 1",
	],
	[
		"ve-nha",
		"Ngày trở về",
		"Biểu diễn",
		85,
		"3585 6432 1353 42 4686 7535 4323 A",
		"1353 2464 1353 5252 4646 3535 5252 1",
	],
];
export function assignment(n: number) {
	if (n > studied)
		return { ...tunes[n - studied - 1], mood: undefined, group: undefined };
	const chapter = chapterOf(n),
		start = (ends[chapter - 1] ?? 0) + 1;
	const group = Math.floor(((n - start) * 4) / (ends[chapter] - start + 1));
	const index = chapter * 4 + group;
	const [id, title, skill, bpm] = studies[index];
	const bars =
		(
			{ "binh-minh": 4, "qua-deo": 4, "hai-dang": 6, "bach-846": 4 } as Record<
				string,
				number
			>
		)[id] ?? 8;
	const offset =
		n - start - Math.ceil((group * (ends[chapter] - start + 1)) / 4);
	const a =
		id === "bach-846"
			? [1, 2, 3, 4, 1, 2][offset]
			: 1 + Math.min(bars - 2, offset);
	const b = id === "bach-846" ? a : offset === 6 ? a : Math.min(bars, a + 1);
	return {
		id,
		title,
		skill,
		bpm,
		a,
		b,
		mood: moods[group],
		group: chapter === 6 ? groups[group] : undefined,
	};
}
export function notesOf(code: string, base: number) {
	const tones: Record<string, string> = {
		A: "135",
		B: "246",
		C: "357",
		D: "146",
	};
	return [...(tones[code] ?? code)].map(
		(d) => base + [0, 2, 4, 5, 7, 9, 11, 12][Number(d) - 1],
	);
}
