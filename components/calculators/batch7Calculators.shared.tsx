'use client'



// 试除法上界:sqrt(1e12)=1e6 次迭代,毫秒级;更大的数直接拒绝,防止页面卡死
export const PRIME_MAX = 1e12
