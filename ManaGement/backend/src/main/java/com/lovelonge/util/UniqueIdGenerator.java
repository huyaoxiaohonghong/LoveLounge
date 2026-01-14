package com.lovelonge.util;

import java.util.UUID;

/**
 * 区块链风格唯一ID生成器
 * 
 * 格式: LV-{时间戳hex}-{随机hash}
 * 示例: LV-18D5A2B4-8f3e9c1a7b2d
 */
public class UniqueIdGenerator {

    private static final String PREFIX = "LV";

    /**
     * 生成唯一ID
     * 
     * @return 格式为 LV-{timestamp_hex}-{random_12chars} 的唯一ID
     */
    public static String generate() {
        // 1. 当前时间戳（毫秒）转16进制
        String timestampHex = Long.toHexString(System.currentTimeMillis()).toUpperCase();

        // 2. 随机UUID取前12位
        String randomPart = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toLowerCase();

        // 3. 组合
        return PREFIX + "-" + timestampHex + "-" + randomPart;
    }

    /**
     * 验证ID格式是否正确
     * 
     * @param uniqueId 待验证的ID
     * @return 是否有效
     */
    public static boolean isValid(String uniqueId) {
        if (uniqueId == null || uniqueId.isEmpty()) {
            return false;
        }
        // 格式: LV-{hex}-{12chars}
        return uniqueId.matches("^LV-[0-9A-F]+-[a-f0-9]{12}$");
    }

    /**
     * 从ID中提取创建时间戳
     * 
     * @param uniqueId 唯一ID
     * @return 创建时间戳（毫秒），如果格式无效返回-1
     */
    public static long extractTimestamp(String uniqueId) {
        if (!isValid(uniqueId)) {
            return -1;
        }
        try {
            String[] parts = uniqueId.split("-");
            return Long.parseLong(parts[1], 16);
        } catch (Exception e) {
            return -1;
        }
    }
}
