package com.lovelonge.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.lovelonge.entity.MpUser;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/**
 * 小程序用户 Mapper
 */
@Mapper
public interface MpUserMapper extends BaseMapper<MpUser> {

    /**
     * 根据 openId 查询用户
     */
    @Select("SELECT * FROM mp_user WHERE open_id = #{openId}")
    MpUser selectByOpenId(String openId);
}
