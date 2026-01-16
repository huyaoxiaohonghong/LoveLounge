package com.lovelonge.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.lovelonge.entity.AIConfig;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/**
 * AI 配置 Mapper
 */
@Mapper
public interface AIConfigMapper extends BaseMapper<AIConfig> {

    /**
     * 根据配置类型获取配置
     */
    @Select("SELECT * FROM ai_config WHERE config_type = #{configType}")
    AIConfig selectByConfigType(String configType);
}
