package com.lovelonge.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.lovelonge.entity.AIGenerationLog;
import org.apache.ibatis.annotations.Mapper;

/**
 * AI 生成记录 Mapper
 */
@Mapper
public interface AIGenerationLogMapper extends BaseMapper<AIGenerationLog> {
}
