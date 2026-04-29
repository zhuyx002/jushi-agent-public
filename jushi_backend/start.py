"""
启动脚本
用于快速启动FastAPI服务
"""

import os
import sys
from pathlib import Path

# 自动切换到项目虚拟环境，优先使用当前解释器，其次回退到已存在的项目环境。
project_root = Path(__file__).resolve().parent
current_python = Path(sys.executable).resolve()
venv_candidates = [
    project_root / ".venv312" / "bin" / "python",
    project_root / ".venv" / "bin" / "python",
]
if not any(parent == project_root for parent in current_python.parents):
    for venv_python in venv_candidates:
        if venv_python.exists() and current_python != venv_python.resolve():
            print(f"切换到项目虚拟环境: {venv_python.parent.parent.name}")
            os.execl(str(venv_python), str(venv_python), *sys.argv)

import uvicorn
from app.core.config import settings

def main():
    """主启动函数"""
    print(f"🚀 启动飞书集成后端服务")
    print(f"📍 地址: http://{settings.HOST}:{settings.PORT}")
    print(f"🔧 调试模式: {settings.DEBUG}")
    print(f"🌐 允许的源: {settings.ALLOWED_ORIGINS}")
    
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        log_level="info"
    )
    
if __name__ == "__main__":
    main()
