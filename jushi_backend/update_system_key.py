import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings
from app.services.encryption_service import encryption_service

async def update_key():
    new_deepseek_key = os.getenv("DEEPSEEK_API_KEY_TO_UPDATE", "").strip()
    new_openai_key = os.getenv("OPENAI_API_KEY_TO_UPDATE", "").strip()

    client = AsyncIOMotorClient(settings.MONGODB_URI)
    db = client[settings.MONGODB_DB_NAME]
    
    print("正在连接数据库更新系统模型 Keys...")

    # 更新 DeepSeek Chat / Reasoner
    if new_deepseek_key:
        encrypted_ds = encryption_service.encrypt(new_deepseek_key)
        result = await db.system_llm_configs.update_one(
            {"model_id": "deepseek-chat"},
            {"$set": {"api_key": encrypted_ds}}
        )
        print(f"DeepSeek Chat 更新: 匹配 {result.matched_count} 条，修改 {result.modified_count} 条")

        result2 = await db.system_llm_configs.update_one(
            {"model_id": "deepseek-reasoner"},
            {"$set": {"api_key": encrypted_ds}}
        )
        print(f"DeepSeek Reasoner 更新: 匹配 {result2.matched_count} 条，修改 {result2.modified_count} 条")
    else:
        print("跳过 DeepSeek Key 更新 (未设置环境变量)")

    # 更新 OpenAI GPT-4o
    if new_openai_key:
        encrypted_oai = encryption_service.encrypt(new_openai_key)
        result3 = await db.system_llm_configs.update_one(
            {"model_id": "gpt-4o"},
            {"$set": {"api_key": encrypted_oai}}
        )
        print(f"GPT-4o 更新: 匹配 {result3.matched_count} 条，修改 {result3.modified_count} 条")
    else:
        print("跳过 OpenAI Key 更新 (未设置环境变量)")

    print("\n✅ 更新完成！现在您可以在前端重新尝试对话了。")
    client.close()

if __name__ == "__main__":
    asyncio.run(update_key())
