package com.vivanet.beautystock.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.vivanet.beautystock.entity.Politica;

public interface PoliticaRepository extends JpaRepository<Politica, Long> {

    List<Politica> findAllByOrderByOrdenAscIdAsc();
}
