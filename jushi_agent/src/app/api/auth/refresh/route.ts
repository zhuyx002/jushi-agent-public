/**
 * 刷新令牌API
 * 现在将请求转发到后端Python服务
 */

import { NextRequest } from 'next/server'
import { API_CONFIG } from '@/lib/api/config'
import { appendSetCookieHeaders, createErrorResponse, createSuccessResponse } from '@/lib/api/proxy'

/**
 * 刷新访问令牌
 * POST /api/auth/refresh
 */
export async function POST(request: NextRequest) {
  try {
    // 从cookie中获取refresh token（后端会自动处理）
    // 调用后端Python服务的刷新令牌API
    const backendUrl = API_CONFIG.getFullUrl('/auth/refresh')

    const refreshToken = request.cookies.get('refresh_token')?.value

    const response = await fetch(backendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(refreshToken ? { Cookie: `refresh_token=${refreshToken}` } : {})
      },
      body: JSON.stringify({})
    })

    const data = await response.json()

    if (!response.ok) {
      return createErrorResponse(data.detail || data.error || '刷新令牌失败', 'REFRESH_ERROR', response.status)
    }

    const responseData = data?.data ?? data
    const sanitizedData = responseData
      ? { ...responseData, refreshToken: undefined }
      : responseData
    const nextResponse = createSuccessResponse(sanitizedData, data.message || '刷新成功')
    appendSetCookieHeaders(nextResponse, response)

    return nextResponse

  } catch (error) {
    console.error('❌ 刷新令牌API错误:', error)
    return createErrorResponse(error instanceof Error ? error.message : '服务器内部错误', 'INTERNAL_ERROR', 500)
  }
}
