package com.lovelonge.service;

import com.lovelonge.common.PageResult;
import com.lovelonge.vo.MpUserVO;

/**
 * 小程序用户服务接口
 */
public interface MpUserService {

    /**
     * 分页查询小程序用户
     *
     * @param current 当前页
     * @param size    每页大小
     * @param keyword 关键词（昵称/手机号）
     * @param status  状态
     * @return 用户分页列表
     */
    PageResult<MpUserVO> getPage(Integer current, Integer size, String keyword, Integer status);

    /**
     * 获取用户详情
     *
     * @param id 用户ID
     * @return 用户详情
     */
    MpUserVO getDetailById(Long id);

    /**
     * 更新用户状态（禁用/启用）
     *
     * @param id     用户ID
     * @param status 状态
     */
    void updateStatus(Long id, Integer status);

    /**
     * 删除用户
     *
     * @param id 用户ID
     */
    void deleteUser(Long id);
}
