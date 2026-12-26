// Each workshop has four guided studies. Uppercase pitches use octave 4,
// lowercase octave 3, H is C5. Brackets combine simultaneous attacks.
export const workshops = [
	[
		"Đọc khóa Sol",
		"Khóa Sol đặt Sol4 trên dòng thứ hai từ dưới. Đi một dòng hoặc khe là một bậc.",
		"Đếm dòng từ trên xuống.",
		"Đặt mắt ở Sol4 rồi đọc từng bước lên xuống.",
		[
			["Mốc Sol4", "GEFG", "Tìm Sol trên dòng hai rồi lùi một quãng ba về Mi."],
			["Dòng Mi và Sol", "EGEG", "Đọc hai dòng thấp nhất, bỏ qua khe Fa."],
			["Hai khe đầu", "FAFA", "Đọc Fa ở khe dưới cùng và La ở khe kế."],
			[
				"Đô giữa trên dòng phụ",
				"CDEG",
				"Tìm nét ngắn dưới khuông rồi đi lên Rê, Mi và Sol.",
			],
		],
	],
	[
		"Đọc khóa Fa",
		"Hai chấm của khóa Fa kẹp dòng Fa3. Dùng tay trái và đọc từ thấp lên cao.",
		"Nhầm Fa3 với Fa4.",
		"Tìm nhóm ba phím đen bên trái Đô giữa rồi lùi một phím trắng.",
		[
			["Mốc Fa3", "fgfe", "Bắt đầu ở Fa, lên Sol rồi trở về Mi."],
			["Khe Đô và Mi", "cece", "Đọc Đô ở khe hai, Mi ở khe ba từ dưới."],
			["Đường đi của âm trầm", "cegf", "Nối Đô, Mi, Sol rồi bước xuống Fa."],
			["La sát đỉnh khuông", "afge", "Đặt La trên dòng cao nhất làm mốc."],
		],
	],
	[
		"Đếm trường độ",
		"Trong nhịp 4/4, nốt đen dài một phách và nốt trắng dài hai phách.",
		"Nhấn lại ở phách cần giữ.",
		"Đếm to cả phách không có cú nhấn mới.",
		[
			["Bốn nốt đen", "CDEF", "Đổi phím sau mỗi tiếng đếm."],
			["Hai nốt trắng", "C-G-", "Giữ Đô hai phách rồi chuyển sang Sol."],
			["Dài trước, ngắn sau", "E-FG", "Đếm một, hai trên Mi, rồi Fa và Sol."],
			["Khép câu bằng nốt trắng", "GFE-", "Giữ Mi đến hết phách bốn."],
		],
	],
	[
		"Khoảng lặng",
		"Dấu nghỉ đen dành một phách im tiếng. Nhả phím trước khoảng nghỉ và giữ nhịp bên trong.",
		"Rút ngắn ô nhịp khi gặp dấu nghỉ.",
		"Gõ nhẹ đầu gối thay cho nốt bị bỏ trống.",
		[
			["Nghỉ ở cuối", "CDE0", "Nhả Mi khi đếm bốn."],
			["Nghỉ giữa câu", "G0EF", "Để phách hai im rồi vào Mi."],
			["Vào sau phách đầu", "0EDC", "Đếm một trong im lặng trước khi đánh Mi."],
			[
				"Đổi bè sau khoảng nghỉ",
				"c0G0",
				"Đánh tay trái ở một và tay phải ở ba.",
			],
		],
	],
	[
		"Dấu hóa",
		"Dấu thăng nâng nửa cung, dấu giáng hạ nửa cung. Dấu bình trả về cao độ tự nhiên.",
		"Tìm phím đen dù giữa Mi và Fa không có phím đen.",
		"Đi từng phím liền kề tính cả phím đen.",
		[
			["Fa thăng", "EF#GF#", "Đặt Fa thăng ở phím đen đầu nhóm ba."],
			["Si giáng", "ABbAG", "Tìm Si giáng ngay bên trái Si."],
			[
				"Trở về nốt tự nhiên",
				"F#G0F",
				"Sau khoảng nghỉ chơi Fa tự nhiên, nghe sự khác biệt.",
			],
			[
				"Đọc hai khóa luân phiên",
				"cGgECDEG",
				"Đổi mắt giữa bè trầm và bè cao, giữ đủ tám phách.",
			],
		],
	],
	[
		"Hai tay gặp nhau",
		"Các nốt xếp dọc được nhấn cùng lúc. T là tay trái, P là tay phải.",
		"Bè trầm vào muộn.",
		"Đặt sẵn cả hai tay trước khi đếm.",
		[
			[
				"Hai nốt Đô",
				"[cC]0[cC]0",
				"Nghe hai nốt cách nhau một quãng tám như một tiếng.",
			],
			["Giữ mốc tay trái", "[cE]G[cF]A", "Để Đô trầm trở lại ở phách ba."],
			[
				"Đi song song",
				"[cC][dD][eE][fF]",
				"Di chuyển hai tay cùng hướng qua bốn bậc.",
			],
			[
				"Hai đường ngược chiều",
				"[cG][dF][eE][fD]",
				"Cho tay trái đi lên trong lúc tay phải đi xuống.",
			],
		],
	],
	[
		"Độc lập tiết tấu",
		"Một tay duy trì nhịp nền, tay kia chọn các điểm vào riêng.",
		"Tay trái chạy theo giai điệu.",
		"Đọc tên tay ở từng phách rồi mới chơi.",
		[
			["Chia câu theo cặp", "cgEG", "Đổi tay sau hai phách."],
			["Đáp ở phách yếu", "cEgF", "Để tay phải đáp ở hai và bốn."],
			["Gặp rồi tách", "[dF]AeG", "Vào cùng phách một rồi tách hai đường."],
			["Ghép lại ở cuối", "cEg[cC]", "Nghe cả hai bè trở về Đô ở phách cuối."],
		],
	],
	[
		"Chuyển vị trí",
		"Nhìn phím đích trước khi rời vị trí cũ. Dịch cả bàn tay theo cẳng tay.",
		"Cố với bằng một ngón.",
		"Đi chậm và thu khoảng cách bằng cách tách hai vị trí.",
		[
			[
				"Tay trái đổi mốc",
				"cega",
				"Chuyển từ Đô lên Sol qua Mi, rồi bước lên La.",
			],
			[
				"Tay phải sang cụm mới",
				"CEGA",
				"Đặt lại bàn tay ở Sol trước khi lên La.",
			],
			[
				"Đổi cả hai vị trí",
				"[cE]G[fA]H",
				"Chuẩn bị Fa và La khi đang chơi Sol.",
			],
			[
				"Trở lại vị trí đầu",
				"[fA]G[cE]C",
				"Nhìn Đô trầm trước khi tay trái quay về.",
			],
		],
	],
	[
		"Nối và ngắt",
		"Legato là nối tiếng, staccato là ngắt gọn. Tập không pedal để nghe phần đuôi.",
		"Chơi ngắn bằng cách đẩy mạnh xuống.",
		"Thử cùng một lực, chỉ đổi lúc nhả.",
		[
			["Câu liền tiếng", "CDEDCDEF", "Đổi phím đúng lúc tiếng sau bắt đầu."],
			["Câu ngắt tiếng", "G0E0C0D0", "Nhả từng nốt trước phách nghỉ."],
			[
				"Nối trên nền ngắt",
				"[cE]F[gG]A",
				"Giữ đường giai điệu liền, nhả bè trầm sớm.",
			],
			[
				"Đổi cách phát âm",
				"cdefG0E0",
				"Nối bốn nốt trái rồi ngắt hai nốt phải.",
			],
		],
	],
	[
		"Đọc theo chiều dọc",
		"Trước mỗi phách, nhận ra nốt thấp nhất rồi nhìn cụm nốt ở trên.",
		"Chơi hợp âm thành các nốt lần lượt.",
		"Chuẩn bị hình bàn tay trên mặt phím rồi hạ cùng lúc.",
		[
			["Quãng ba tay phải", "[CE]0[DF]0", "Nghe cả hai nốt mỗi quãng."],
			[
				"Quãng ba tay trái",
				"[ce]0[df]0",
				"Đổi cặp phím mà không nhấc tay quá cao.",
			],
			[
				"Bè trầm và hai nốt cao",
				"[cEG]0[dFA]0",
				"Thêm một nốt trầm vào quãng ba.",
			],
			[
				"Bốn âm cân bằng",
				"[ceEG]0[dfFA]0",
				"Thử từng tay trước khi ghép bốn nốt.",
			],
		],
	],
	[
		"Giữ mạch hai tay",
		"Tập đoạn nối trước, sau đó ráp phách đầu của câu tiếp theo.",
		"Dừng ở vạch ô nhịp.",
		"Lặp phách bốn và phách một trước khi chơi lại câu.",
		[
			["Nhịp nền hai ô", "cGgEcFgD", "Đếm đến bốn hai lần, không thêm phách."],
			["Hỏi và đáp", "ceg0GEC0", "Đáp lại cùng hình đi xuống ở bè trên."],
			[
				"Đổi bè dẫn",
				"[cC]DEG[gG]fed",
				"Cho tay trái tiếp quản chuyển động sau phách năm.",
			],
			[
				"Kiểm tra hai tay",
				"[cE]G[dF]A[eG]F[gD][cC]",
				"Giữ đều tám phách qua ba lần đổi vị trí.",
			],
		],
	],
	[
		"Gam Đô trưởng",
		"Gam là các bậc sắp theo cao độ. Đô trưởng dùng các phím trắng.",
		"Ngón cái đi vòng quá xa.",
		"Đưa ngón cái lại gần Fa trong lúc ngón giữa chơi Mi.",
		[
			["Nửa gam đi lên", "CDEFG", "Dùng tay phải 1, 2, 3, 1, 2."],
			["Luồn ngón cái", "EFGFE", "Đổi 3 sang 1 trên Mi và Fa rồi quay lại."],
			["Một quãng tám đi lên", "CDEFGABH", "Dùng 1, 2, 3, 1, 2, 3, 4, 5."],
			[
				"Một quãng tám đi xuống",
				"HBAGFEDC",
				"Qua Fa bằng ngón cái rồi đặt ngón giữa trên Mi.",
			],
		],
	],
	[
		"Nhận diện giọng",
		"Âm chủ là điểm nghỉ ổn định. So sánh nốt sát âm chủ trước khi kết câu.",
		"Bỏ dấu hóa đặc trưng.",
		"Đọc trước phím đen và hát nốt kết.",
		[
			["Sol trưởng có Fa thăng", "DEF#G", "Nghe Fa thăng dẫn lên Sol."],
			[
				"Fa trưởng có Si giáng",
				"FABbA",
				"Nhận ra Si giáng trong nhóm ba phím đen.",
			],
			["La thứ tự nhiên", "ABHBA", "Nghe màu thứ khi quay về La."],
			["La thứ hòa thanh", "EFG#A", "Nâng Sol lên Sol thăng để dẫn về La."],
		],
	],
	[
		"Cấu tạo hợp âm",
		"Hợp âm ba gồm âm gốc, âm ba và âm năm. Đổi âm ba sẽ thay màu trưởng, thứ.",
		"Bỏ mất nốt giữa.",
		"Chơi rời ba nốt rồi chồng lại.",
		[
			["Đô trưởng", "CEG[CEG]", "So sánh Đô, Mi, Sol rời và cùng lúc."],
			["Rê thứ", "DFA[DFA]", "Đặt Rê làm âm gốc và nghe Fa."],
			["Mi thứ", "EGB[EGB]", "Giữ hình ba ngón khi đổi vị trí."],
			["Đô thứ", "CEbG[CEbG]", "Hạ Mi nửa cung và so với Đô trưởng."],
		],
	],
	[
		"Thế đảo",
		"Đổi nốt thấp nhất trong cùng một bộ ba tạo thế đảo. Tên hợp âm vẫn theo âm gốc.",
		"Đổi cả bộ ba thay vì đổi thứ tự.",
		"Đọc lại ba tên nốt sau mỗi lần di chuyển.",
		[
			["Đảo một Đô trưởng", "EGH[EGH]", "Đặt Mi dưới Sol và Đô cao."],
			["Đảo hai Fa trưởng", "CFA[CFA]", "Để Đô ở dưới Fa và La."],
			["Đảo một La thứ", "CEA[CEA]", "Giữ Đô thấp nhất, nghe La ở trên."],
			[
				"Đảo hai Rê thứ",
				"aDF[aDF]",
				"Tay trái chơi La thấp, tay phải chơi Rê và Fa ở trên.",
			],
		],
	],
	[
		"Nối hợp âm",
		"Giữ các nốt chung ở cùng vị trí giúp giảm bước nhảy giữa hai hợp âm.",
		"Nhấc cả bàn tay khi đổi một nốt.",
		"Tìm hai nốt chung trước khi đổi.",
		[
			[
				"Đô trưởng sang La thứ",
				"[CEG]0[CEA]0",
				"Giữ vị trí Đô và Mi, chuyển Sol sang La.",
			],
			[
				"La thứ sang Fa trưởng",
				"[CEA]0[CFA]0",
				"Đổi Mi thành Fa, giữ hai nốt ngoài.",
			],
			[
				"Fa trưởng sang Rê thứ",
				"[CFA]0[DFA]0",
				"Dịch Đô sang Rê, giữ Fa và La.",
			],
			[
				"Dẫn về Đô trưởng",
				"[gDB]0[cEG]0",
				"Nghe âm trầm Sol về Đô cùng hai nốt cao.",
			],
		],
	],
	[
		"Hòa âm và tiết tấu",
		"Âm trầm xác định nền, bè trên có thể chơi hợp âm khối hoặc rải.",
		"Tăng tốc ở nhóm rải.",
		"Gõ phách riêng rồi đặt mỗi nốt đúng vào tiếng gõ.",
		[
			[
				"Khối và rải",
				"[CEG]CEG",
				"Giữ cùng một nhịp khi chuyển từ khối sang rải.",
			],
			[
				"Đệm sau phách mạnh",
				"c[EG]g[EG]",
				"Đặt cặp Mi Sol ở phách hai và bốn.",
			],
			["Vòng bốn âm trầm", "c[EG]a[CE]f[AC]g[BD]", "Nghe nền Đô, La, Fa, Sol."],
			[
				"Kiểm tra hòa âm",
				"[cEG]G[aCE]E[fAC]F[gBD][cEG]",
				"Chuẩn bị cặp nốt tiếp theo trong khi chơi nốt đơn.",
			],
		],
	],
	[
		"Đường nét câu nhạc",
		"Một câu có điểm đến và điểm nghỉ. Hát trước để chọn nốt cần làm nổi.",
		"Nhấn mọi nốt như nhau.",
		"Hát câu bằng một hơi rồi bắt chước bằng tay.",
		[
			["Đầu câu mềm", "CEFG", "Vào Đô nhẹ và hướng tới Sol."],
			["Điểm tựa ở giữa", "DEAG", "Dành âm thanh đầy nhất cho La."],
			["Đuôi câu", "AGFE", "Giảm lực dần từ La về Mi."],
			[
				"Khoảng thở",
				"EGF0EDC0",
				"Để khoảng lặng chia hai ý mà không thêm phách.",
			],
		],
	],
	[
		"Thang lực",
		"Piano nghĩa là nhẹ, forte là mạnh. So sánh hai mức khi giữ nguyên tốc độ.",
		"Dùng tốc độ để thay cho âm lượng.",
		"Chơi cùng máy đếm và chỉ đổi tốc độ hạ phím.",
		[
			["Hai sắc độ", "ECE0ECE0", "Lặp câu lần hai nhẹ hơn lần đầu."],
			["Tăng dần", "CDEFGABH", "Để mỗi nốt lớn hơn một chút tới Đô cao."],
			["Giảm dần", "HAGFEDC0", "Lùi dần âm lượng nhưng giữ tiếng cuối rõ."],
			[
				"Tiếng vọng",
				"GECDGECD",
				"Cho bốn phách sau nghe xa hơn bốn phách đầu.",
			],
		],
	],
	[
		"Pedal theo hòa âm",
		"Đổi pedal sau khi bấm hòa âm mới. Nghe xem tiếng cũ đã tắt chưa.",
		"Đạp liên tục làm lẫn hai nền.",
		"Bỏ pedal, nghe hai nền riêng rồi thêm lại từng lần đổi.",
		[
			[
				"Bắt âm sau phím",
				"[cE]0[gD]0",
				"Đạp sau khi bấm, nhả trước phách nghỉ.",
			],
			[
				"Đổi nền chậm",
				"[cE]G[fA]H",
				"Nhả rồi đạp lại ngay sau khi đổi từ Đô sang Fa.",
			],
			["Giữ câu sạch", "[dF]A[gB]D", "Đổi pedal khi nền Rê chuyển sang Sol."],
			[
				"Kết câu có pedal",
				"[gD]B[cE]0",
				"Buông pedal ở phách nghỉ để kết thúc rõ.",
			],
		],
	],
	[
		"Cân bằng các bè",
		"Voicing là phân bố âm lượng giữa các bè để người nghe nhận ra giai điệu.",
		"Âm trầm lấn nốt cao.",
		"Hát bè trên, thêm tay trái nhỏ nhất có thể nghe.",
		[
			["Nổi nốt trên", "[CE][CF][CG][CE]", "Giữ Đô nhẹ để nghe Mi Fa Sol Mi."],
			[
				"Giấu nền trầm",
				"[cG][cA][cH][cG]",
				"Giữ tay trái nhẹ và đều qua bốn lần đánh.",
			],
			[
				"Đưa bè trầm ra trước",
				"[cG][dG][eG][fG]",
				"Làm rõ đường đi lên dưới nốt Sol lặp.",
			],
			[
				"Trao giai điệu",
				"[cE]FG0[gD]fe0",
				"Nghe điểm chuyển câu từ phải sang trái.",
			],
		],
	],
	[
		"Nghe và chỉnh",
		"So sánh hai lượt chỉ thay đổi một yếu tố để nhận ra nguyên nhân.",
		"Đổi cả lực và nhịp trong cùng lượt.",
		"Chọn một tiêu chí nghe trước khi chơi.",
		[
			[
				"Âm đầu và âm cuối",
				"EGAGFDEC",
				"Đối chiếu độ rõ của Mi đầu và Đô cuối.",
			],
			[
				"Sửa nốt nhô",
				"CEGECEGE",
				"Nghe xem ngón cái có làm Đô đột ngột lớn hơn.",
			],
			[
				"Chọn điểm thở",
				"DFA0EGB0",
				"Thử hai độ dài đuôi câu trước khoảng nghỉ.",
			],
			[
				"Kiểm tra biểu cảm",
				"[cE]FGH[fA]G[cE]0",
				"Tạo một đỉnh ở Đô cao rồi kết nhẹ, tự nghe lại.",
			],
		],
	],
	[
		"Vòng rải điện ảnh",
		"Hợp âm rải trải các âm theo thời gian. Giữ đường đi liền mạch qua điểm đổi hướng.",
		"Dừng ở đỉnh vòng rải.",
		"Lặp riêng ba nốt quanh điểm quay.",
		[
			["Rải ba âm", "CEGE", "Đi qua Sol rồi trở về Mi mà không dừng."],
			[
				"Rải bốn vị trí",
				"CEGH",
				"Đưa tay phải theo đường đi lên, không giữ căng các ngón.",
			],
			["Quay đầu ở đỉnh", "EGHGEGHE", "Để nốt ngay sau Đô cao vào đúng nhịp."],
			["Gối hai vòng", "CEGEDFAF", "Chuyển từ Mi sang Rê ngay trên phách năm."],
		],
	],
	[
		"Độ đều khi đổi nền",
		"Giữ các khoảng thời gian bằng nhau trong khi tay trái đổi âm trầm.",
		"Đợi tay trái rồi mới bắt đầu vòng mới.",
		"Đặt sẵn vị trí trầm trước phách một.",
		[
			["Rải trên nền Đô", "[cC]EGE[cC]EGE", "Đặt Đô trầm đúng đầu mỗi vòng."],
			["Đổi sang Rê", "[cC]EGE[dD]FAF", "Chuyển cả hai tay cùng lúc sang Rê."],
			[
				"Vòng đi xuống",
				"[eB]GEG[dA]FDF",
				"Bắt đầu ở nốt cao nhất rồi đi xuống.",
			],
			["Hai hướng rải", "[cC]EGH[fH]AFA", "Đổi hướng ngay khi đổi nền."],
		],
	],
	[
		"Mẫu lặp ostinato",
		"Ostinato là một hình tiết tấu hoặc cao độ lặp lại dưới giai điệu thay đổi.",
		"Mẫu lặp nhanh dần khi thuộc tay.",
		"Nghe đều từng phách nhỏ trước khi ghép.",
		[
			["Hai âm nền", "cgcgcgcg", "Giữ Đô Sol ổn định qua hai ô."],
			["Dời mẫu", "cgcgdfdf", "Giữ nhịp và chuyển cặp Đô Sol sang Rê Fa."],
			["Nền có khoảng trống", "cg0gcg0g", "Giữ im phách ba ở cả hai ô."],
			["Đảo trọng âm", "gcgcgcgc", "Đánh dấu nhẹ phách một trên Sol."],
		],
	],
	[
		"Giai điệu trên nền lặp",
		"Tay trái giữ chu kỳ trong khi tay phải vào ở các vị trí khác nhau.",
		"Cả hai tay nghỉ cùng lúc.",
		"Đọc riêng tám nốt trái và đánh dấu nơi tay phải tham gia.",
		[
			["Giai điệu thưa", "[cE]gcg[cG]gcg", "Chỉ thêm tay phải ở đầu mỗi ô."],
			[
				"Giai điệu lệch phách",
				"c[gE]cg c[gF]cg",
				"Thêm Mi và Fa ở phách hai mà vẫn giữ nền.",
			],
			[
				"Tăng mật độ",
				"[cE]g[cG]g[cA][gG][cF][gE]",
				"Từ hai nốt trên chuyển thành bốn nốt.",
			],
			[
				"Đổi nền giữ đỉnh",
				"[cG]gcg[dG]ad a",
				"Nhắc lại Sol cao khi nền đổi từ Đô sang Rê.",
			],
		],
	],
	[
		"Giọng hát ở bè trên",
		"Hình dung một giọng hát trên nền hợp âm và chọn nốt cao làm đường dẫn.",
		"Nốt giữa hợp âm át đường hát.",
		"Chơi riêng các nốt cao rồi thêm từng nốt thấp.",
		[
			[
				"Hai lớp âm thanh",
				"[cG][dA][eB][fH]",
				"Hướng tai theo Sol La Si Đô cao.",
			],
			[
				"Đệm tĩnh",
				"[CE][CG][CA][CG]",
				"Giữ Đô đều nhưng làm nổi Mi Sol La Sol.",
			],
			[
				"Nốt đệm chuyển động",
				"[cG][eG][dA][fA]",
				"Nghe hai cặp Sol và La trên nền thay đổi.",
			],
			[
				"Đỉnh giai điệu",
				"[cE][dF][eG][fH][gB][fA][eG][cE]",
				"Dồn đường hát tới Đô cao rồi rút nhẹ.",
			],
		],
	],
	[
		"Khoảng ngân",
		"Tiếng ngân nối các hòa âm khi tay đã rời phím. Giữ khoảng lặng có chủ đích.",
		"Để tiếng trước kéo qua dấu nghỉ.",
		"Nghe phần âm tắt riêng trước khi vào câu sau.",
		[
			[
				"Ngân hai phách",
				"G-E-C-D-",
				"Theo dõi tiếng giảm tự nhiên trong từng cặp phách.",
			],
			["Ngân rồi ngắt", "A-0GE-0C", "Đóng hẳn tiếng trước khi đánh Sol và Đô."],
			[
				"Hòa âm đổi màu",
				"[cE]G[fA]G[dF]A[gD]G",
				"Đổi pedal sau mỗi âm trầm mới.",
			],
			[
				"Khoảng không cuối cảnh",
				"[cG]E[gD]0[cE]GC0",
				"Chừa trọn phách cuối để tiếng biến mất.",
			],
		],
	],
	[
		"Quãng tám linh hoạt",
		"Hai nốt cùng tên cách nhau tám bậc. Nếu khó với, chia hai tay hoặc chơi lần lượt, không cố căng.",
		"Khóa cứng bàn tay khi nhảy.",
		"Chạm thầm phím đích trước, giữ cổ tay linh hoạt.",
		[
			[
				"Hai Đô nối tiếp",
				"CHCH",
				"Dịch cả tay giữa hai vị trí, không cần giữ mở quãng.",
			],
			[
				"Quãng tám chia tay",
				"[cC][dD][eE][gG]",
				"Mỗi tay phụ trách một nốt của quãng tám.",
			],
			[
				"Đáp ở quãng trên",
				"ceg0CEG0",
				"Nhắc lại hình Đô Mi Sol cao hơn một quãng tám.",
			],
			[
				"Điểm nhấn đôi",
				"[cC]EGH[gG]EDC",
				"Chỉ mở rộng âm vực ở hai phách đầu ô.",
			],
		],
	],
	[
		"Xây dựng cao trào",
		"Cao trào cần có điểm đến và khoảng lùi. Tăng mật độ trước khi tăng lực.",
		"Dùng hết âm lượng ngay từ ô đầu.",
		"Chọn phách đỉnh và đánh dấu mức lực ở đầu câu.",
		[
			[
				"Mở rộng âm vực",
				"CEDFEGAH",
				"Mở từng bước đến Đô cao, thu hẹp bằng cách đổi tay nếu cần.",
			],
			[
				"Từ đơn đến đôi",
				"CEG[cH][dA][eG][fA][gB]",
				"Thêm âm trầm sau ba nốt mở đầu.",
			],
			[
				"Rút khỏi đỉnh",
				"[cH]BAG[fF]EDC",
				"Rút dần lực về Đô giữa, giữ tốc độ.",
			],
			[
				"Kiểm tra nhạc phim",
				"[cC]EGH[fA][gB][cH]0",
				"Đặt đỉnh ở phách bảy và ngắt rõ ở tám.",
			],
		],
	],
	[
		"Thị tấu có chuẩn bị",
		"Thị tấu là chơi lần đầu từ khuông. Quan sát trước nhịp, khóa và điểm đổi hướng.",
		"Dừng để chữa từng nốt.",
		"Đọc trước một phách và trở lại ở mốc kế tiếp.",
		[
			["Quét đầu khuông", "EGFD", "Xác định nốt đầu, nốt cuối rồi mới đánh."],
			[
				"Nhìn trước một phách",
				"CFEGDAEG",
				"Nhìn nốt sau khi tay đang ở nốt trước.",
			],
			["Đọc cụm", "CEDFDFEG", "Nhận ra cặp quãng ba di chuyển lên."],
			[
				"Đọc dấu nghỉ sớm",
				"0CEG0DFA",
				"Nhìn dấu nghỉ đầu mỗi nhóm trước khi đếm.",
			],
		],
	],
	[
		"Chia tác phẩm",
		"Chia theo chỗ đổi hòa âm hoặc điểm thở thay vì độ dài trang giấy.",
		"Lúc nào cũng bắt đầu lại từ đầu.",
		"Đặt A và B quanh một chỗ nối khó.",
		[
			["Mốc đầu câu", "[cE]G[eB]G", "Nhớ âm trầm ở đầu mỗi nhóm hai phách."],
			["Điểm kết câu", "GFE0EDC0", "Xác định hai nốt đứng trước khoảng nghỉ."],
			[
				"Hai phía vạch nhịp",
				"CEGAHFED",
				"Tách riêng La và Đô cao rồi ghép lại.",
			],
			[
				"Bắt đầu từ giữa",
				"DFAGCEFD",
				"Ghi nhớ nốt Đô ở phách năm làm điểm vào dự phòng.",
			],
		],
	],
	[
		"Luyện chậm có mục tiêu",
		"Chọn tốc độ cho phép nghe rõ lỗi. Chỉ tăng khi hai lượt cùng điều kiện đạt yêu cầu.",
		"Tăng tốc sau một lượt may mắn.",
		"Giữ nguyên đoạn và so sánh hai lượt liên tiếp.",
		[
			["Chọn nhịp nền", "DGFA", "Bắt đầu ở 40 BPM, đếm đều bốn tiếng."],
			[
				"Tách tay vướng",
				"cegfdfag",
				"Luyện riêng bè trầm và nghe phách đổi hướng.",
			],
			[
				"Ghép ở tốc độ thấp",
				"[cE]g[dF]a[eG]b[fA]g",
				"Tập chậm tới khi hai âm đầu phách khớp.",
			],
			[
				"Thử tăng năm BPM",
				"CEGFDGFE",
				"Sau hai lượt chắc, tăng đúng một nấc rồi so sánh.",
			],
		],
	],
	[
		"Trí nhớ và phục hồi",
		"Dùng mốc âm trầm, hình tay và âm thanh để nhớ đường đi.",
		"Chỉ dựa vào trí nhớ vận động.",
		"Hát nốt đầu của mỗi đoạn trước khi chạm phím.",
		[
			["Nhớ đường trầm", "cafgcafg", "Đọc Đô La Fa Sol rồi chơi từ trí nhớ."],
			[
				"Mốc hình tay",
				"[CEG]0[DFA]0[EGH]0[CEG]0",
				"Chuẩn bị ba hình hợp âm và điểm trở về.",
			],
			[
				"Trở lại đúng phách",
				"CE00DFAG",
				"Giữ nhịp trong hai phách trống rồi vào Rê.",
			],
			[
				"Điểm vào thứ hai",
				"[cE]GAC[fA]HGF",
				"Nhớ cặp Fa La ở giữa câu để vào lại.",
			],
		],
	],
	[
		"Chạy thử chương trình",
		"Biểu diễn thử gồm cả chuẩn bị, chơi và kết thúc. Tập không dừng để sửa.",
		"Đánh lại ngay sau lỗi nhỏ.",
		"Giữ mạch rồi ghi nhớ ô cần sửa sau lượt.",
		[
			[
				"Chuẩn bị trước tiếng đầu",
				"0EGAHGE0",
				"Hít vào trong phách trống, đặt sẵn tay.",
			],
			[
				"Nối đoạn tương phản",
				"cgeg[D F]AGF",
				"Chuyển từ nền nhẹ sang cặp Rê Fa rõ tiếng.",
			],
			[
				"Đi qua chỗ khó",
				"[cC]G[eB]G[fA]H[gB]D",
				"Giữ mắt ở âm trầm tiếp theo.",
			],
			[
				"Kết thúc chủ động",
				"[fA]G[gB]D[cE]GC0",
				"Giữ khoảng im sau nốt cuối, không thêm tiếng.",
			],
		],
	],
	[
		"Biểu diễn trọn vẹn",
		"Chơi một lượt từ đầu đến cuối, sau đó chọn đúng một điều để cải thiện.",
		"Chỉ đánh giá bằng số nốt sai.",
		"Tách nhịp, độ rõ của giai điệu và độ liền mạch khi tự nhận xét.",
		[
			[
				"Chọn nhịp mở đầu",
				"CEGAHGEC",
				"Lấy hai phách chuẩn bị trong đầu trước khi chơi.",
			],
			[
				"Giữ tuyến giai điệu",
				"[cE]G[fA]H[gB]A[cG]E",
				"Hát bè trên trong đầu để giữ câu liền.",
			],
			[
				"Chơi không dừng",
				"[cC]EGH[aA]G[fF][gD]",
				"Đi qua từng mốc trầm dù có nốt chưa rõ.",
			],
			[
				"Buổi diễn cuối khóa",
				"[cE]G[aH]A[fA]G[gD][cE]",
				"Thử câu kết, rồi chơi trọn tác phẩm với một điểm cao trào.",
			],
		],
	],
] as const;
