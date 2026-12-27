# Triển khai Aria Piano. Chạy trên VPS, từ thư mục repo. Xem docs/van-hanh.md.
.DEFAULT_GOAL := help
.PHONY: help check preflight build deploy backup rollback releases status logs health

DEPLOY := sh scripts/deploy.sh

help: ## Liệt kê các lệnh
	@awk -F ':.*## ' '/^[a-z]+:.*## / {printf "  make %-10s %s\n", $$1, $$2}' $(firstword $(MAKEFILE_LIST))

check: ## Kiểm tra mã và build trên máy phát triển (cần pnpm)
	pnpm check
	pnpm build

preflight: ## Kiểm tra cấu hình, git, mạng và nơi sao lưu
	@$(DEPLOY) preflight

build: ## Build image theo commit hiện tại và chạy smoke
	@$(DEPLOY) build

deploy: ## Build, sao lưu, thử migration trên bản sao rồi chuyển bản mới
	@$(DEPLOY) deploy

backup: ## Dừng ngắn ứng dụng để tạo bản sao mã hóa
	@$(DEPLOY) backup

rollback: ## Quay lui về trước một lần nâng cấp: make rollback STAMP=...
	@$(DEPLOY) rollback "$(STAMP)"

releases: ## Xem các lần nâng cấp và STAMP để quay lui
	@$(DEPLOY) releases

status: ## Xem trạng thái container
	@$(DEPLOY) status

logs: ## Theo dõi nhật ký
	@$(DEPLOY) logs

health: ## Kiểm tra /api/health qua tên miền thật
	@$(DEPLOY) health
