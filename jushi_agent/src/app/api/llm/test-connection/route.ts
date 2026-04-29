import { NextRequest } from 'next/server'
import { UserRole } from '@/types/auth'
import { createErrorResponse, createSuccessResponse, resolveAuthorizationHeader } from '@/lib/api/proxy'
import { API_CONFIG } from '@/lib/api/config'

const FORBIDDEN_HOSTNAMES = new Set([
    'localhost',
    '0.0.0.0',
    '127.0.0.1',
    '::1',
    '169.254.169.254',
    'metadata.google.internal',
])

function isPrivateIpv4(hostname: string) {
    const parts = hostname.split('.').map((part) => Number(part))
    if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
        return false
    }

    const [a, b] = parts
    return a === 10
        || a === 127
        || (a === 169 && b === 254)
        || (a === 172 && b >= 16 && b <= 31)
        || (a === 192 && b === 168)
        || a === 0
}

function isAllowedBaseUrl(baseUrl: string) {
    try {
        const parsed = new URL(baseUrl)
        const hostname = parsed.hostname.toLowerCase()
        const isLocalDevHttp = process.env.NODE_ENV !== 'production'
            && parsed.protocol === 'http:'
            && (hostname === 'localhost' || hostname === '127.0.0.1')

        if (!isLocalDevHttp && parsed.protocol !== 'https:') {
            return false
        }

        if (!isLocalDevHttp && (FORBIDDEN_HOSTNAMES.has(hostname) || isPrivateIpv4(hostname))) {
            return false
        }

        return true
    } catch {
        return false
    }
}

/**
 * 测试LLM API连接
 * POST /api/llm/test-connection
 */
export async function POST(request: NextRequest) {
    try {
        const authorization = resolveAuthorizationHeader(request)
        if (!authorization) {
            return createErrorResponse('请先登录', 'AUTHENTICATION_ERROR', 401)
        }

        const meResponse = await fetch(API_CONFIG.getFullUrl('/auth/me'), {
            method: 'GET',
            headers: {
                Authorization: authorization,
            },
            credentials: 'include',
            cache: 'no-store',
        })

        const meResult = await meResponse.json().catch(() => null)
        if (!meResponse.ok || !meResult?.success) {
            return createErrorResponse('认证校验失败', 'AUTHENTICATION_ERROR', meResponse.status || 401)
        }

        if (meResult.data?.user?.role !== UserRole.ADMIN) {
            return createErrorResponse('仅管理员可测试模型连接', 'AUTHORIZATION_ERROR', 403)
        }

        const body = await request.json()
        const { baseUrl, apiKey } = body

        if (!baseUrl || !apiKey) {
            return createErrorResponse('缺少 baseUrl 或 apiKey', 'VALIDATION_ERROR', 400)
        }

        if (!isAllowedBaseUrl(baseUrl)) {
            return createErrorResponse('Base URL 不安全，仅允许可信 HTTPS 地址', 'VALIDATION_ERROR', 400)
        }

        let url = baseUrl
        if (!url.endsWith('/')) url += '/'
        url += 'models'

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${apiKey}`
            }
        })

        if (!response.ok) {
            let errorMsg = `连接失败 (HTTP ${response.status})`
            try {
                const errData = await response.json()
                if (errData.error?.message) {
                    errorMsg = errData.error.message
                }
            } catch {
                const text = await response.text()
                if (text) errorMsg += `: ${text.substring(0, 100)}`
            }
            return createErrorResponse(errorMsg, 'CONNECTION_ERROR', response.status)
        }

        return createSuccessResponse(null, '连接成功！API 密钥和地址可用。')
    } catch (error) {
        console.error('测试LLM连接失败:', error)
        return createErrorResponse(
            error instanceof Error ? error.message : '网络请求失败，请检查 Base URL 是否正确',
            'NETWORK_ERROR',
            500
        )
    }
}
