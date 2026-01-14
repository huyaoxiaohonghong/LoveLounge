package com.lovelonge.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.lovelonge.entity.MpUser;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

/**
 * 小程序用户 Mapper
 */
@Mapper
public interface MpUserMapper extends BaseMapper<MpUser> {

    /**
     * 根据用户名查询用户
     */
    @Select("SELECT * FROM mp_user WHERE username = #{username}")
    MpUser selectByUsername(@Param("username") String username);

    /**
     * 根据唯一ID查询用户
     */
    @Select("SELECT * FROM mp_user WHERE unique_id = #{uniqueId}")
    MpUser selectByUniqueId(@Param("uniqueId") String uniqueId);

    /**
     * 检查用户名是否存在
     */
    @Select("SELECT COUNT(*) FROM mp_user WHERE username = #{username}")
    int countByUsername(@Param("username") String username);
}
