import { versions, validate } from "../src/lib/learn/course";
for (const version of versions) validate(version);
console.log("Đã kiểm tra giáo trình 24 bài và 48 bài tập.");
